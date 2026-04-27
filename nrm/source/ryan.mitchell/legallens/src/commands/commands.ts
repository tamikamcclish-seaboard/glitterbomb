/**
 * Ribbon command handlers for LegalLens
 */

/* global Office */

Office.onReady(() => {
  // Commands are ready
});

/**
 * Opens the version comparison dialog
 */
function openCompare(event: Office.AddinCommands.Event): void {
  // TODO: Implement comparison flow
  Office.context.ui.displayDialogAsync(
    `${window.location.origin}/taskpane.html?view=compare`,
    { height: 60, width: 40 },
    (result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        const dialog = result.value;
        dialog.addEventHandler(
          Office.EventType.DialogMessageReceived,
          () => {
            dialog.close();
          }
        );
      }
    }
  );
  event.completed();
}

/**
 * Opens the clause library browser
 */
function openLibrary(event: Office.AddinCommands.Event): void {
  // TODO: Open library panel
  Office.context.ui.displayDialogAsync(
    `${window.location.origin}/taskpane.html?view=library`,
    { height: 70, width: 50 },
    (result) => {
      if (result.status === Office.AsyncResultStatus.Succeeded) {
        const dialog = result.value;
        dialog.addEventHandler(
          Office.EventType.DialogMessageReceived,
          () => {
            dialog.close();
          }
        );
      }
    }
  );
  event.completed();
}

// Register functions for Office ribbon commands
(globalThis as any).openCompare = openCompare;
(globalThis as any).openLibrary = openLibrary;
