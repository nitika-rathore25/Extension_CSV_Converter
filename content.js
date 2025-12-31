// (function () {
//     const styleEl = document.createElement("style");
//     styleEl.textContent = `
// .cr-hover-outline {
//   outline: 2px solid rgba(255,107,107,0.9) !important;
//   cursor: crosshair !important;
// }
// .cr-selected-outline {
//   outline: 3px solid rgba(46, 204, 113, 0.95) !important;
//   box-shadow: 0 4px 12px rgba(34, 139, 34, 0.08) !important;
// }
// body.cr-extract-mode {
//   cursor: crosshair !important;
// }
// `;
//     document.head.appendChild(styleEl);

//     let active = false;
//     let lastHovered = null;

//     function onMouseOver(e) {
//         if (!active) return;
//         if (lastHovered) lastHovered.classList.remove("cr-hover-outline");
//         lastHovered = e.target;
//         lastHovered.classList.add("cr-hover-outline");
//     }

//     function onMouseOut(e) {
//         if (!active) return;
//         e.target.classList.remove("cr-hover-outline");
//     }

//     function onClick(e) {
//         if (!active) return;
//         e.preventDefault();
//         e.stopPropagation();

//         if (lastHovered) {
//             lastHovered.classList.remove("cr-hover-outline");
//             lastHovered.classList.add("cr-selected-outline");
//             setTimeout(() => lastHovered.classList.remove("cr-selected-outline"), 1400);
//         }

//         deactivate();

//         // pick a reasonably large record container; fallback to clicked element
//         const container =
//             e.target.closest(".record-container, .crPrices, .card, .row, [data-row], .cabinType") ||
//             e.target;
//         const htmlContent = container.outerHTML;

//         chrome.storage.local.set({ extractedHTML: htmlContent }, () => {
//             chrome.runtime.sendMessage({ action: "htmlReady", html: htmlContent });
//         });
//     }

//     function activate() {
//         if (active) return;
//         active = true;
//         document.body.classList.add("cr-extract-mode");
//         document.addEventListener("mouseover", onMouseOver, true);
//         document.addEventListener("mouseout", onMouseOut, true);
//         document.addEventListener("click", onClick, true);
//     }

//     function deactivate() {
//         if (!active) return;
//         active = false;
//         document.body.classList.remove("cr-extract-mode");
//         if (lastHovered) lastHovered.classList.remove("cr-hover-outline");
//         document.removeEventListener("mouseover", onMouseOver, true);
//         document.removeEventListener("mouseout", onMouseOut, true);
//         document.removeEventListener("click", onClick, true);
//     }

//     chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
//         if (msg && msg.action === "enableClickMode") {
//             activate();
//             sendResponse({ status: "click-mode-enabled" });
//         } else if (msg && msg.action === "disableClickMode") {
//             deactivate();
//             sendResponse({ status: "click-mode-disabled" });
//         }
//     });
// })();





// (function () {
//     const styleEl = document.createElement("style");
//     styleEl.textContent = `
//     .cr-hover-outline {outline:2px solid rgba(255,107,107,0.9)!important; cursor:crosshair!important;}
//     .cr-selected-outline {outline:3px solid rgba(46,204,113,0.95)!important; box-shadow:0 4px 12px rgba(34,139,34,0.08)!important;}
//     body.cr-extract-mode {cursor:crosshair!important;}
//     `;
//     document.head.appendChild(styleEl);

//     let active = false, lastHovered = null;

//     function onMouseOver(e) { if (!active) return; if (lastHovered) lastHovered.classList.remove("cr-hover-outline"); lastHovered = e.target; lastHovered.classList.add("cr-hover-outline"); }
//     function onMouseOut(e) { if (!active) return; e.target.classList.remove("cr-hover-outline"); }
//     function onClick(e) {
//         if (!active) return;
//         e.preventDefault(); e.stopPropagation();
//         if (lastHovered) { lastHovered.classList.remove("cr-hover-outline"); lastHovered.classList.add("cr-selected-outline"); setTimeout(() => lastHovered.classList.remove("cr-selected-outline"), 1400); }
//         deactivate();
//         const container = e.target.closest(".record-container, .crPrices, .card, .row, [data-row], .cabinType") || e.target;
//         const htmlContent = container.outerHTML;
//         chrome.storage.local.set({ extractedHTML: htmlContent }, () => { chrome.runtime.sendMessage({ action: "htmlReady", html: htmlContent }); });
//     }

//     function activate() { if (active) return; active = true; document.body.classList.add("cr-extract-mode"); document.addEventListener("mouseover", onMouseOver, true); document.addEventListener("mouseout", onMouseOut, true); document.addEventListener("click", onClick, true); }
//     function deactivate() { if (!active) return; active = false; document.body.classList.remove("cr-extract-mode"); if (lastHovered) lastHovered.classList.remove("cr-hover-outline"); document.removeEventListener("mouseover", onMouseOver, true); document.removeEventListener("mouseout", onMouseOut, true); document.removeEventListener("click", onClick, true); }

//     chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
//         if (msg?.action === "enableClickMode") { activate(); sendResponse({ status: "click-mode-enabled" }); }
//         else if (msg?.action === "disableClickMode") { deactivate(); sendResponse({ status: "click-mode-disabled" }); }
//     });
// })();


(function () {
    const styleEl = document.createElement("style");
    styleEl.textContent = `
    .cr-hover-outline {
      outline: 2px solid rgba(255,107,107,0.9) !important;
      cursor: crosshair !important;
    }
    .cr-selected-outline {
      outline: 3px solid rgba(46,204,113,0.95) !important;
      box-shadow: 0 4px 12px rgba(34,139,34,0.08) !important;
    }
    body.cr-extract-mode {
      cursor: crosshair !important;
    }
  `;
    document.head.appendChild(styleEl);

    let active = false;
    let lastHovered = null;

    function onMouseOver(e) {
        if (!active) return;
        if (lastHovered) lastHovered.classList.remove("cr-hover-outline");
        lastHovered = e.target;
        lastHovered.classList.add("cr-hover-outline");
    }

    function onMouseOut(e) {
        if (!active) return;
        e.target.classList.remove("cr-hover-outline");
    }

    function onClick(e) {
        if (!active) return;
        e.preventDefault();
        e.stopPropagation();

        if (lastHovered) {
            lastHovered.classList.remove("cr-hover-outline");
            lastHovered.classList.add("cr-selected-outline");
            setTimeout(() => {
                lastHovered.classList.remove("cr-selected-outline");
            }, 1400);
        }

        // Try to pick a good container, fallback to clicked element
        const container =
            e.target.closest(
                ".record-container, .crPrices, .card, .row, [data-row], .cabinType"
            ) || e.target;


        const htmlContent = container.outerHTML;

        chrome.storage.local.set({ extractedHTML: htmlContent }, () => {
            chrome.runtime.sendMessage({ action: "htmlReady", html: htmlContent });
        });

        deactivate();
    }

    function activate() {
        if (active) return;
        active = true;
        document.body.classList.add("cr-extract-mode");
        document.addEventListener("mouseover", onMouseOver, true);
        document.addEventListener("mouseout", onMouseOut, true);
        document.addEventListener("click", onClick, true);
    }

    function deactivate() {
        if (!active) return;
        active = false;
        document.body.classList.remove("cr-extract-mode");
        if (lastHovered) lastHovered.classList.remove("cr-hover-outline");
        document.removeEventListener("mouseover", onMouseOver, true);
        document.removeEventListener("mouseout", onMouseOut, true);
        document.removeEventListener("click", onClick, true);
    }

    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
        if (msg?.action === "enableClickMode") {
            activate();
            sendResponse({ status: "click-mode-enabled" });
        } else if (msg?.action === "disableClickMode") {
            deactivate();
            sendResponse({ status: "click-mode-disabled" });
        }
    });
})();
