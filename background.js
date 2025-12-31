// chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
//     if (message && message.action === "start-extract") {
//         try {
//             const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
//             if (!tab || !tab.id) {
//                 sendResponse({ status: "error", message: "No active tab" });
//                 return;
//             }

//             await chrome.scripting.executeScript({
//                 target: { tabId: tab.id },
//                 files: ["content.js"]
//             });

//             chrome.tabs.sendMessage(tab.id, { action: "enableClickMode" }, () => { });
//             sendResponse({ status: "injected" });
//         } catch (err) {
//             console.error("Injection error:", err);
//             sendResponse({ status: "error", message: err && err.message });
//         }
//         return true; // async
//     }
// });



chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
    if (message && message.action === "start-extract") {
        try {
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id) {
                sendResponse({ status: "error", message: "No active tab" });
                return;
            }

            await chrome.scripting.executeScript({
                target: { tabId: tab.id },
                files: ["content.js"]
            });

            chrome.tabs.sendMessage(tab.id, { action: "enableClickMode" }, () => { });
            sendResponse({ status: "injected" });
        } catch (err) {
            console.error("Injection error:", err);
            sendResponse({ status: "error", message: err && err.message });
        }

        return true; // async
    }
});
