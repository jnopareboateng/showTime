import { ipcMain, screen } from "electron";
import { IPC } from "@shared/ipc-channels";
import { getDb } from "../db/index";
import {
  createOutputWindow,
  destroyAllOutputWindows,
  getAllOutputWindows,
  applyDisplayProfile,
} from "../windows/output-window";
import { getOperatorWindow } from "../windows/operator-window";
import type {
  DisplayInfo,
  DisplayProfile,
  OutputAssignment,
  OutputSlidePayload,
} from "@shared/types";

//  Register F11 on the operator window via before-input-event so Electron's
//  built-in F11 handler doesn't swallow it before the renderer sees it.
//  Toggles fullscreen on all output windows directly in the main process.
export function registerF11Fullscreen(): void {
  const win = getOperatorWindow();
  if (!win) return;
  win.webContents.on("before-input-event", (event, input) => {
    if (
      input.type === "keyDown" &&
      input.key === "F11" &&
      !input.control &&
      !input.alt &&
      !input.shift &&
      !input.meta
    ) {
      // Prevent renderer/browser handling to avoid double-toggle.
      event.preventDefault();
      togglePresentationFullscreen();
    }
  });
}

function togglePresentationFullscreen(): void {
  const operator = getOperatorWindow();
  const outputs = getAllOutputWindows();
  const currentOutput = outputs.find(o => !o.window.isDestroyed())?.window;
  const current = (currentOutput ? (currentOutput.isKiosk() || currentOutput.isFullScreen()) : undefined)
    ?? operator?.isFullScreen()
    ?? false;
  const next = !current;

  // Output windows: use kiosk + fullscreen for reliable "true fullscreen"
  // semantics across platforms (including taskbar/menu suppression).
  for (const out of outputs) {
    if (!out.window.isDestroyed()) {
      out.window.setKiosk(next);
      out.window.setFullScreen(next);
    }
  }

  // Operator app window: always mirror fullscreen so the user sees
  // fullscreen on the main Electron UI, not only the output display.
  if (operator && !operator.isDestroyed()) {
    operator.setFullScreen(next);
  }
}

export function registerDisplayHandlers(): void {
  ipcMain.handle(IPC.DISPLAY_LIST, (): DisplayInfo[] => {
    return screen.getAllDisplays().map((d) => ({
      id: String(d.id),
      label: d.label || `Display ${d.id}`,
      width: d.size.width,
      height: d.size.height,
      scaleFactor: d.scaleFactor,
      isPrimary: d.id === screen.getPrimaryDisplay().id,
      bounds: d.bounds,
    }));
  });

  ipcMain.handle(IPC.DISPLAY_ASSIGN, (_event, assignment: OutputAssignment) => {
    destroyAllOutputWindows();
    if (assignment.role !== "unassigned") {
      createOutputWindow(assignment.displayId, assignment.role);
    }
    return true;
  });

  ipcMain.handle(
    IPC.DISPLAY_PROFILE_SAVE,
    (_event, profile: DisplayProfile) => {
      const db = getDb();
      db.prepare(
        `
      INSERT OR REPLACE INTO display_profiles (id, name, data, created_at)
      VALUES (?, ?, ?, ?)
    `,
      ).run(
        profile.id,
        profile.name,
        JSON.stringify(profile),
        profile.createdAt,
      );
      return true;
    },
  );

  ipcMain.handle(IPC.DISPLAY_PROFILE_LOAD, (_event, profileId: string) => {
    const db = getDb();
    const row = db
      .prepare("SELECT data FROM display_profiles WHERE id = ?")
      .get(profileId) as { data: string } | undefined;
    if (!row) return null;
    const profile = JSON.parse(row.data) as DisplayProfile;
    applyDisplayProfile(profile);
    return profile;
  });

  ipcMain.handle(IPC.DISPLAY_PROFILE_LIST, (): DisplayProfile[] => {
    const db = getDb();
    const rows = db
      .prepare("SELECT data FROM display_profiles ORDER BY created_at DESC")
      .all() as Array<{ data: string }>;
    return rows.map((r) => JSON.parse(r.data) as DisplayProfile);
  });

  ipcMain.handle(IPC.DISPLAY_PROFILE_DELETE, (_event, profileId: string) => {
    const db = getDb();
    db.prepare("DELETE FROM display_profiles WHERE id = ?").run(profileId);
    return true;
  });

  // Live output commands — forwarded to all matching output windows
  ipcMain.handle(
    IPC.OUTPUT_SHOW_SLIDE,
    (_event, payload: OutputSlidePayload) => {
      const start = Date.now();
      const outputs = getAllOutputWindows();
      for (const out of outputs) {
        if (out.role === payload.role || payload.role === "live") {
          if (!out.window.isDestroyed() && !out.window.webContents.isDestroyed()) {
            out.window.webContents.send(IPC.OUTPUT_SHOW_SLIDE, payload);
          }
        }
      }
      const elapsed = Date.now() - start;
      if (elapsed > 100) {
        console.warn(
          `[output:show-slide] IPC dispatch took ${elapsed}ms — target < 100ms`,
        );
      }
      return true;
    },
  );

  const broadcastToAll = (channel: string) => {
    for (const out of getAllOutputWindows()) {
      if (!out.window.isDestroyed() && !out.window.webContents.isDestroyed()) {
        out.window.webContents.send(channel);
      }
    }
  };

  ipcMain.handle(IPC.OUTPUT_TOGGLE_FULLSCREEN, () => {
    togglePresentationFullscreen();
    return true;
  });

  ipcMain.handle(IPC.OUTPUT_OPEN_WINDOW, async () => {
    // If an output window already exists, just bring it to front.
    const existing = getAllOutputWindows().find(o => o.role === 'live' && !o.window.isDestroyed())?.window;
    if (existing) {
      if (!existing.isVisible()) existing.show();
      existing.focus();
      return true;
    }

    // Otherwise create one on secondary display when available.
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();
    const target = displays.find(d => d.id !== primary.id) ?? primary;
    const win = createOutputWindow(String(target.id), "live");
    if (!win.isVisible()) win.show();
    win.focus();

    // Wait until the output page's WebGL renderer is initialised
    await new Promise<void>((resolve) => {
      win.webContents.once('did-finish-load', () => resolve());
      // Safety timeout — don't hang forever
      setTimeout(resolve, 5000);
    });
    // Extra frame budget for WebGL init
    await new Promise(r => setTimeout(r, 300));
    return true;
  });

  // Open stage display (confidence monitor)
  ipcMain.handle(IPC.OUTPUT_OPEN_STAGE, async () => {
    // Check if a stage window already exists
    const existing = getAllOutputWindows().find(o => o.role === 'stage' && !o.window.isDestroyed());
    if (existing) {
      if (!existing.window.isVisible()) existing.window.show();
      existing.window.focus();
      return true;
    }

    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();
    // Prefer a display that isn't already used for live output
    const liveDisplayIds = getAllOutputWindows().filter(o => o.role === 'live').map(o => o.displayId);
    const available = displays.filter(d => !liveDisplayIds.includes(String(d.id)) && d.id !== primary.id);
    const target = available[0] ?? primary;
    const win = createOutputWindow(String(target.id) + '-stage', 'stage');
    // Override bounds — stage doesn't need fullscreen, use a reasonable window
    win.setSize(800, 500);
    win.center();
    if (!win.isVisible()) win.show();
    win.focus();

    // Wait until the stage page is fully loaded before returning, so callers
    // can safely send the first slide payload immediately after openStage().
    await new Promise<void>((resolve) => {
      if (!win.webContents.isLoadingMainFrame()) {
        resolve();
        return;
      }
      win.webContents.once('did-finish-load', () => resolve());
      setTimeout(resolve, 5000);
    });
    await new Promise(r => setTimeout(r, 150));
    return true;
  });

  // Close all output windows
  ipcMain.handle(IPC.OUTPUT_CLOSE_WINDOW, () => {
    destroyAllOutputWindows();
    return true;
  });

  ipcMain.handle(IPC.OUTPUT_BLACKOUT, () => {
    broadcastToAll(IPC.OUTPUT_BLACKOUT);
    return true;
  });
  ipcMain.handle(IPC.OUTPUT_WHITE, () => {
    broadcastToAll(IPC.OUTPUT_WHITE);
    return true;
  });
  ipcMain.handle(IPC.OUTPUT_LOGO, () => {
    broadcastToAll(IPC.OUTPUT_LOGO);
    return true;
  });
  ipcMain.handle(IPC.OUTPUT_CLEAR, () => {
    broadcastToAll(IPC.OUTPUT_CLEAR);
    return true;
  });

  // Nav commands from output window → forward to operator
  ipcMain.on(IPC.OUTPUT_NAV_ADVANCE, () => {
    const win = getOperatorWindow();
    if (win && !win.isDestroyed()) win.webContents.send(IPC.OUTPUT_NAV_ADVANCE);
  });
  ipcMain.on(IPC.OUTPUT_NAV_PREVIOUS, () => {
    const win = getOperatorWindow();
    if (win && !win.isDestroyed()) win.webContents.send(IPC.OUTPUT_NAV_PREVIOUS);
  });

  // Screen change events — push to operator renderer
  screen.on("display-added", () => pushDisplayChanged());
  screen.on("display-removed", () => pushDisplayChanged());
  screen.on("display-metrics-changed", () => pushDisplayChanged());
}

function pushDisplayChanged(): void {
  const win = getOperatorWindow();
  if (win && !win.isDestroyed()) {
    win.webContents.send(IPC.DISPLAY_CHANGED);
  }
}
