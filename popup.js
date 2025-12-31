// popup.js — updated with checkbox keys selection AND JSON display
// Full file — checkboxes + read-only JSON side-by-side

document.addEventListener("DOMContentLoaded", () => {
    const extractBtn = document.getElementById("extractBtn");
    const resetBtn = document.getElementById("resetBtn");
    const convertBtn = document.getElementById("convertBtn");
    const convertNoApiBtn = document.getElementById("convertNoApiBtn");
    const downloadHtmlBtn = document.getElementById("downloadHtmlBtn");
    const saveCsvBtn = document.getElementById("saveCsvBtn");
    const htmlOutput = document.getElementById("htmlOutput");
    const csvOutput = document.getElementById("csvOutput");
    const htmlInfo = document.getElementById("htmlInfo");
    const csvInfo = document.getElementById("csvInfo");
    const status = document.getElementById("status");
    const jsonInfo = document.getElementById("jsonInfo");
    // const mergeCsvBtn = document.getElementById("mergeCsvBtn");
    // const csvFileInput = document.getElementById("csvFileInput");
    const keysCheckboxContainer = document.getElementById("keysCheckboxContainer");
    const jsonFlowTextarea = document.getElementById("jsonFlowTextarea");
    document.getElementById('year').textContent = new Date().getFullYear();

    // Add these variables at the top with other declarations
    let mergedCsvData = "";
    let mergeCount = 0;
    // const downloadMergedBtn = document.getElementById("downloadMergedBtn");
    // const mergeDownloadCsvBtn = document.getElementById("mergeDownloadCsvBtn");
    const mergedCountDisplay = document.getElementById("mergedCount");

    // Background variables for JSON storage
    let scrapingPlanJson = null;
    let currentKeys = [];
    let selectedKeys = [];
    let userEditedJson = false;
    const baseFileInput = document.getElementById("baseFileInput");
    const appendBtn = document.getElementById("appendBtn");
    const downloadFullBtn = document.getElementById("downloadFullBtn");
    const appendTable = document.getElementById("appendTable");



    let baseFileHandle = null;
    let tableData = [];


    const originalConvertBtnText = "Convert to CSV";
    const originalConvertNoApiBtnText = "Convert to CSV (No API)";

    console.log("Popup script loaded.");

    /* ============================================================
       APPEND FEATURE — FUNCTIONS
    ============================================================ */
    async function restoreBaseFile() {
        try {
            const { baseFileName, baseFileData, mergeCount: storedMergeCount } = await chrome.storage.local.get([
                "baseFileName",
                "baseFileData",
                "mergeCount"
            ]);

            if (baseFileData && baseFileName) {
                // Restore tableData from storage
                tableData = baseFileData
                    .trim()
                    .split("\n")
                    .filter(Boolean)
                    .map(r => r.split(","));

                // Restore merge count
                mergeCount = storedMergeCount || 0;
                updateMergeCountDisplay();

                // Show file name
                updateFileNameDisplay(baseFileName);

                renderAppendTable();
                updateDownloadButtonState();
                appendBtn.disabled = false;

                setStatus(`Restored file: "${baseFileName}" with ${tableData.length - 1} rows (${mergeCount} merges)`, false);
                console.log("File restored from storage, merge count:", mergeCount);
            } else {
                // No file selected yet
                appendBtn.disabled = true;
                downloadFullBtn.disabled = true;
                mergeCount = 0;
                updateMergeCountDisplay();
                renderAppendTable();
            }
        } catch (err) {
            console.error("Error restoring file:", err);
            appendBtn.disabled = true;
            downloadFullBtn.disabled = true;
            mergeCount = 0;
            updateMergeCountDisplay();
        }
    }
    async function handleBaseFileSelect(event) {
        try {
            const file = event.target.files[0];
            if (!file) {
                setStatus("No file selected", true);
                appendBtn.disabled = true;
                downloadFullBtn.disabled = true;
                return;
            }

            // Read the file content
            const text = await file.text();

            // Count initial rows (excluding header)
            const initialRows = text.trim().split("\n").filter(Boolean);
            const initialRowCount = initialRows.length - 1; // Exclude header

            // Store file data and merge count
            await chrome.storage.local.set({
                baseFileName: file.name,
                baseFileData: text,
                mergeCount: 0, // Reset merge count on new file selection
                initialRowCount: initialRowCount
            });

            // Parse CSV data from selected file
            tableData = text
                .trim()
                .split("\n")
                .filter(Boolean)
                .map(r => r.split(","));

            // Reset merge count
            mergeCount = 0;
            updateMergeCountDisplay();

            // Update UI - show table data from file
            renderAppendTable();
            updateDownloadButtonState();
            appendBtn.disabled = false;

            // Show selected file name
            updateFileNameDisplay(file.name);

            setStatus(`File "${file.name}" loaded successfully with ${initialRowCount} rows`, false);
            console.log("File loaded:", file.name, "Rows:", initialRowCount);
        } catch (err) {
            setStatus(`Error loading file: ${err.message}`, true);
            console.error("File load error:", err);
            appendBtn.disabled = true;
            downloadFullBtn.disabled = true;
        }
    }
    // Add new function to update file name display
    function updateFileNameDisplay(fileName) {
        if (selectedFileDisplay) {
            selectedFileDisplay.textContent = `Selected file: ${fileName}`;
            selectedFileDisplay.style.display = "block";
        }
    }
    function updateMergeCountDisplay() {
        if (mergedCountDisplay) {
            mergedCountDisplay.textContent = mergeCount;
            console.log("Merge count updated:", mergeCount);
        }
    }



    async function handleAppend() {
        // Check if CSV data exists
        if (!csvOutput.value.trim()) {
            setStatus("No CSV data to append. Please extract/convert data first.", true);
            return;
        }

        // Check if base file is selected
        if (!tableData || tableData.length === 0) {
            setStatus("Please select a base CSV file first using 'Choose File'", true);
            return;
        }

        // Verify file is still in storage
        const { baseFileName, baseFileData } = await chrome.storage.local.get(["baseFileName", "baseFileData"]);
        if (!baseFileName || !baseFileData) {
            setStatus("Base file lost. Please reselect the file.", true);
            appendBtn.disabled = true;
            return;
        }

        try {
            const rows = csvOutput.value
                .trim()
                .split("\n")
                .slice(1) // skip header
                .filter(Boolean)
                .map(r => r.split(","));

            if (rows.length === 0) {
                setStatus("No data rows to append", true);
                return;
            }

            // Add new rows to tableData
            tableData.push(...rows);

            // Increment merge count
            mergeCount++;

            // Save updated data and merge count to storage
            const updatedCsv = tableData.map(r => r.join(",")).join("\n");
            await chrome.storage.local.set({
                baseFileData: updatedCsv,
                mergeCount: mergeCount
            });

            // Update merge count display
            updateMergeCountDisplay();

            // Update table display
            renderAppendTable();
            updateDownloadButtonState();

            setStatus(`✓ Successfully appended ${rows.length} rows to "${baseFileName}" (Merge #${mergeCount})`, false);
            console.log("Appended rows:", rows.length, "Total rows:", tableData.length, "Merge count:", mergeCount);
        } catch (err) {
            setStatus(`Error appending data: ${err.message}`, true);
            console.error("Append error:", err);
        }
    }

    function updateDownloadButtonState() {
        if (downloadFullBtn) {
            // Enable button only if table has more than just header row
            const hasData = tableData && tableData.length > 1;
            downloadFullBtn.disabled = !hasData;
            console.log("Download button state:", hasData ? "enabled" : "disabled");
        }
    }



    function renderAppendTable() {
        if (!appendTable) return;

        appendTable.innerHTML = "";

        if (!tableData || tableData.length === 0) {
            appendTable.innerHTML = '<tr><td colspan="100%" style="text-align:center; padding:20px; color:#666;">No file selected. Choose a CSV file to begin.</td></tr>';
            updateDownloadButtonState();
            return;
        }

        tableData.forEach((row, i) => {
            const tr = document.createElement("tr");
            row.forEach(cell => {
                const td = document.createElement(i === 0 ? "th" : "td");
                td.textContent = cell;
                tr.appendChild(td);
            });
            appendTable.appendChild(tr);
        });

        updateDownloadButtonState();
        console.log("Table rendered with", tableData.length, "rows");
    }
    function downloadFullTable() {
        if (!tableData || tableData.length === 0) {
            setStatus("No data to download", true);
            return;
        }

        const csv = tableData.map(r => r.join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);

        // Get filename from storage
        chrome.storage.local.get("baseFileName", ({ baseFileName }) => {
            a.download = baseFileName || "full_data.csv";
            a.click();
            setStatus(`Downloaded ${tableData.length - 1} rows to "${a.download}"`, false);
        });
    }

    /* ============================================================
       APPEND FEATURE — EVENT BINDINGS
    ============================================================ */


    if (baseFileInput) baseFileInput.addEventListener("change", handleBaseFileSelect);
    if (appendBtn) appendBtn.addEventListener("click", handleAppend);
    if (downloadFullBtn) downloadFullBtn.addEventListener("click", downloadFullTable);

    // Initialize on load
    restoreBaseFile();
    // ---------- JSON display update function ----------
    function updateJsonDisplay(scrapingPlan) {
        if (!scrapingPlan) {
            jsonFlowTextarea.value = "";
            return;
        }

        // Pretty print the JSON for display
        jsonFlowTextarea.value = JSON.stringify(scrapingPlan, null, 2);
        console.debug("JSON display updated");
    }

    // Add JSON change listener with auto-save
    jsonFlowTextarea.addEventListener("input", async () => {
        userEditedJson = true;
        console.debug("User edited JSON manually");

        const jsonText = jsonFlowTextarea.value.trim();

        if (!jsonText) {
            console.debug("JSON textarea is empty");
            return;
        }

        // Validate JSON structure
        const validation = validateAndParseJson(jsonText);

        if (!validation.valid) {
            // Show error but don't block
            setStatus(`Invalid JSON: ${validation.error}`, true);
            return;
        }

        // Valid JSON - auto-save it
        const newJson = validation.data;
        const newKeys = extractKeysFromJson(newJson);

        // Update scraping plan immediately
        scrapingPlanJson = newJson;
        currentKeys = newKeys;
        selectedKeys = [...newKeys];

        // Update checkboxes
        renderKeyCheckboxes(newKeys, true);

        // Update info
        jsonInfo.textContent = `JSON auto-saved — ${newKeys.length} keys available`;

        // Save to storage
        await saveStateToStorage({
            scrapingPlan: newJson,
            jsonFlow: newKeys,
            selectedKeys: newKeys
        });

        console.debug("JSON auto-saved:", newJson);
    });


    // Function to validate and parse JSON
    function validateAndParseJson(jsonText) {
        try {
            const parsed = JSON.parse(jsonText);

            // Validate structure
            if (!parsed.rowSelector) {
                throw new Error("Missing 'rowSelector' field in JSON");
            }

            if (!parsed.fields || typeof parsed.fields !== 'object') {
                throw new Error("Missing or invalid 'fields' object in JSON");
            }

            return { valid: true, data: parsed };
        } catch (err) {
            return { valid: false, error: err.message };
        }
    }

    // Function to show warning and get user confirmation
    function showJsonWarning(oldKeys, newKeys, callback) {
        const missingKeys = oldKeys.filter(k => !newKeys.includes(k));
        const addedKeys = newKeys.filter(k => !oldKeys.includes(k));

        let message = "⚠️ JSON has been modified!\n\n";

        if (missingKeys.length > 0) {
            message += `❌ Keys removed: ${missingKeys.join(", ")}\n`;
        }

        if (addedKeys.length > 0) {
            message += `✅ Keys added: ${addedKeys.join(", ")}\n`;
        }

        message += "\nWe will update the keys according to your new JSON.\n\n";
        message += "Click OK to continue or Cancel to revert changes.";

        const userConfirmed = confirm(message);

        if (userConfirmed) {
            callback(true);
        } else {
            // Show continuous warning
            showContinuousWarning(oldKeys, newKeys, callback);
        }
    }

    // Function to show continuous warning until user clicks OK
    function showContinuousWarning(oldKeys, newKeys, callback) {
        const message = "⚠️ You must accept the JSON changes to continue!\n\n" +
            "The keys have been modified and need to be updated.\n\n" +
            "Click OK to proceed with the new JSON configuration.";

        const userConfirmed = confirm(message);

        if (userConfirmed) {
            callback(true);
        } else {
            // Keep showing warning
            setTimeout(() => {
                showContinuousWarning(oldKeys, newKeys, callback);
            }, 100);
        }
    }

    // Function to extract keys from JSON
    function extractKeysFromJson(json) {
        const keys = [];

        if (json.parentFields) {
            keys.push(...Object.keys(json.parentFields));
        }

        if (json.fields) {
            keys.push(...Object.keys(json.fields));
        }

        return keys;
    }

    // ---------- Checkbox rendering function ----------
    function renderKeyCheckboxes(keys, selectAll = true) {
        keysCheckboxContainer.innerHTML = "";
        currentKeys = keys;

        if (!keys || keys.length === 0) {
            keysCheckboxContainer.innerHTML = '<div style="color: #94a3b8; font-size: 12px; padding: 8px;">No keys available. Run API conversion first.</div>';
            return;
        }

        // Initialize selectedKeys if needed
        if (selectAll) {
            selectedKeys = [...keys];
        }

        keys.forEach(key => {
            const item = document.createElement("div");
            item.className = "key-checkbox-item";

            const checkbox = document.createElement("input");
            checkbox.type = "checkbox";
            checkbox.id = `key_${key}`;
            checkbox.value = key;
            checkbox.checked = selectedKeys.includes(key);

            const label = document.createElement("label");
            label.htmlFor = `key_${key}`;
            label.textContent = key;

            // Save on tick/untick
            checkbox.addEventListener("change", async (e) => {
                if (e.target.checked) {
                    if (!selectedKeys.includes(key)) {
                        selectedKeys.push(key);
                    }
                } else {
                    selectedKeys = selectedKeys.filter(k => k !== key);
                }

                // Save to storage immediately
                await saveStateToStorage({ selectedKeys: selectedKeys });
                console.debug("Selected keys updated and saved:", selectedKeys);
            });

            item.appendChild(checkbox);
            item.appendChild(label);
            keysCheckboxContainer.appendChild(item);
        });

        console.debug("Rendered checkboxes for keys:", keys, "selectedKeys:", selectedKeys);
    }

    // ---------- CSV helpers ----------
    function parseCsvHeaders(csv) {
        console.debug("parseCsvHeaders called, csv length:", csv ? csv.length : 0);
        if (!csv) return [];
        const lines = csv.split("\n").filter((l) => l.trim());
        if (!lines.length) return [];
        const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ''));
        console.debug("Parsed headers:", headers);
        return headers;
    }

    function parseCsvRows(csv) {
        console.debug("parseCsvRows called, csv length:", csv ? csv.length : 0);
        const lines = (csv || "").split("\n").filter((l) => l.trim());
        if (lines.length <= 1) return [];
        const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ''));
        const rows = [];
        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(",").map((v) => v.trim().replace(/^"|"$/g, ''));
            const row = {};
            headers.forEach((h, idx) => {
                row[h] = values[idx] || "";
            });
            rows.push(row);
        }
        console.debug("Parsed rows count:", rows.length, "sample row:", rows[0] || null);
        return rows;
    }

    function jsonToCsv(rows, keys) {
        console.debug("jsonToCsv called, rows:", rows ? rows.length : 0, "keys:", keys ? keys.length : 0);
        if (!rows || !rows.length || !keys || !keys.length) return "";

        const headerLine = keys.join(",");

        const seen = new Set();
        const valueLines = [];

        for (const row of rows) {
            const values = keys.map(k => {
                const val = row[k] != null ? String(row[k]) : "";
                return val.replace(/"/g, '""');
            });

            // Create unique signature for the entire row
            const signature = values.join("||");

            if (seen.has(signature)) continue;

            seen.add(signature);
            valueLines.push(values.map(v => `"${v}"`).join(","));
        }

        const csv = [headerLine, ...valueLines].join("\n");
        console.debug("jsonToCsv produced length:", csv.length);
        return csv;
    }


    // ---------- DOM helper ----------
    function createDocFromHtml(html) {
        console.debug("createDocFromHtml called, html length:", html ? html.length : 0);
        return new DOMParser().parseFromString(html, "text/html");
    }

    // ---------- Hard-coded plans for known patterns ----------
    function getHardCodedPlan(htmlContent, headers) {
        console.debug("getHardCodedPlan called; headers:", headers);
        const doc = createDocFromHtml(htmlContent);
        const text = doc.body ? doc.body.innerText.toLowerCase() : "";

        if (text.includes("prices from") && doc.querySelector(".crPrices .cabinType")) {
            console.debug("Hard-coded plan matched: cruise price cards (cabin rows)");
            return {
                rowSelector: ".crPrices .cabinType",
                parentSelector: ".crPrices",
                fields: {
                    cabinType: ".label",
                    price: ".price",
                    perDay: ".perDay"
                },
                parentFields: {
                    title: ".cruise-title",
                    vendor: ".vendor",
                    portList: ".port-list",
                    departureDates: ".departure-dates",
                    bonusOffers: ".bonus-offers"
                }
            };
        }

        if (doc.querySelector(".agent-card, .advisor-card")) {
            if (headers[0] && headers[0].toLowerCase() === "name") {
                console.debug("Hard-coded plan matched: travel agent cards");
                return {
                    rowSelector: ".agent-card, .advisor-card",
                    fields: {
                        name: ".agent-name, .advisor-name, .name",
                        location: ".location",
                        agency: ".agency",
                        specialty_destinations: ".specialty-destinations, .destinations",
                        specialty_interests: ".specialty-interests, .interests"
                    }
                };
            }
        }

        console.debug("No hard-coded plan matched.");
        return null;
    }

    // ---------- Generic scraping-plan builder (from API CSV) ----------
    function buildScrapingPlanFromCsv(htmlContent, headers, csvRows) {
        console.debug("buildScrapingPlanFromCsv called", {
            htmlLength: htmlContent ? htmlContent.length : 0,
            headersCount: headers ? headers.length : 0,
            csvRowsCount: csvRows ? csvRows.length : 0
        });
        const doc = createDocFromHtml(htmlContent);
        if (!doc || !doc.body) {
            console.debug("Document invalid in buildScrapingPlanFromCsv");
            return null;
        }
        if (!headers || !headers.length || !csvRows || csvRows.length < 2) {
            console.debug("Insufficient headers/csvRows to build plan");
            return null;
        }

        const plan = { rowSelector: "", fields: {}, parentSelector: null, parentFields: {} };

        function findByText(text) {
            if (!text) return null;
            const trimmed = String(text).trim();
            if (!trimmed) return null;
            const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_ELEMENT, null);
            let node;
            while ((node = walker.nextNode())) {
                const t = (node.textContent || "").trim();
                if (t && t.includes(trimmed)) {
                    return node;
                }
            }
            return null;
        }

        function lowestCommonAncestor(a, b) {
            if (!a || !b) return null;
            const seen = new Set();
            let cur = a;
            while (cur) {
                seen.add(cur);
                cur = cur.parentElement;
            }
            cur = b;
            while (cur) {
                if (seen.has(cur)) return cur;
                cur = cur.parentElement;
            }
            return null;
        }

        const firstRow = csvRows[0];
        const secondRow = csvRows[1];
        const candidateAncestors = [];

        const rowLevelHeaders = [];
        const parentLevelHeaders = [];

        headers.forEach((h) => {
            const v1 = firstRow[h];
            const v2 = secondRow[h];
            if (v1 !== v2) {
                rowLevelHeaders.push(h);
            } else if (v1 && v2) {
                parentLevelHeaders.push(h);
            }
        });

        console.debug("Row-level headers:", rowLevelHeaders);
        console.debug("Parent-level headers:", parentLevelHeaders);

        rowLevelHeaders.forEach((h) => {
            const v1 = firstRow[h];
            const v2 = secondRow[h];
            if (!v1 || !v2) {
                console.debug(`Skipping header "${h}" because example values missing`);
                return;
            }
            const el1 = findByText(v1);
            const el2 = findByText(v2);
            if (!el1 || !el2) {
                console.debug(`Could not find elements for header "${h}" with values:`, v1, v2);
                return;
            }
            const lca = lowestCommonAncestor(el1, el2);
            if (lca && lca.tagName) {
                candidateAncestors.push(lca);
                console.debug(`Candidate ancestor added for header "${h}":`, lca.tagName, lca.className);
            }
        });

        console.debug("Candidate ancestors count:", candidateAncestors.length);

        let rowAncestor = null;
        let maxCount = 0;
        candidateAncestors.forEach((a) => {
            const tag = a.tagName.toLowerCase();
            const cls = (a.className || "").toString().trim();
            let selector;
            if (cls) {
                const mainClass = cls.split(/\s+/)[0];
                selector = `${tag}.${mainClass}`;
            } else {
                selector = tag;
            }
            const count = doc.querySelectorAll(selector).length;
            console.debug("Ancestor selector", selector, "count:", count);
            if (count > 1 && count >= maxCount) {
                maxCount = count;
                rowAncestor = a;
            }
        });

        if (!rowAncestor) {
            plan.rowSelector = "body";
            console.debug("No row ancestor chosen; falling back to 'body'");
        } else {
            const tag = rowAncestor.tagName.toLowerCase();
            const cls = (rowAncestor.className || "").toString().trim();
            if (cls) {
                const mainClass = cls.split(/\s+/)[0];
                plan.rowSelector = `${tag}.${mainClass}`;
            } else {
                plan.rowSelector = tag;
            }
            console.debug("Selected rowSelector:", plan.rowSelector);

            if (rowAncestor.parentElement) {
                const parentTag = rowAncestor.parentElement.tagName.toLowerCase();
                const parentCls = (rowAncestor.parentElement.className || "").toString().trim();
                if (parentCls) {
                    const mainClass = parentCls.split(/\s+/)[0];
                    plan.parentSelector = `${parentTag}.${mainClass}`;
                } else {
                    plan.parentSelector = parentTag;
                }
                console.debug("Selected parentSelector:", plan.parentSelector);
            }
        }

        function buildRelativeSelector(ancestor, el) {
            if (!ancestor || !el) return "";
            if (ancestor === el) return "";
            const path = [];
            let cur = el;
            while (cur && cur !== ancestor && cur.nodeType === 1) {
                path.unshift(cur);
                cur = cur.parentElement;
            }
            if (!path.length) return "";

            const parts = path.map((node) => {
                const tag = node.tagName.toLowerCase();
                const cls = (node.className || "").toString().trim();
                if (cls) {
                    const firstClass = cls.split(/\s+/)[0];
                    return `${tag}.${firstClass}`;
                }
                if (node.hasAttribute("data-up-from-currency-unit-major")) {
                    return `${tag}[data-up-from-currency-unit-major]`;
                }
                return tag;
            });

            return parts.join(" ");
        }

        rowLevelHeaders.forEach((h) => {
            const exampleValue = firstRow[h];
            if (!exampleValue) {
                plan.fields[h] = "";
                return;
            }
            const el = findByText(exampleValue);
            if (!el) {
                plan.fields[h] = "";
                console.debug(`Could not find element for header "${h}" example "${exampleValue}"`);
                return;
            }
            const base = rowAncestor || doc.body;
            let rel = buildRelativeSelector(base, el);
            if (!rel) {
                const tag = el.tagName.toLowerCase();
                const cls = (el.className || "").toString().trim();
                if (cls) {
                    rel = `${tag}.${cls.split(/\s+/)[0]}`;
                } else if (el.hasAttribute("data-up-from-currency-unit-major")) {
                    rel = `${tag}[data-up-from-currency-unit-major]`;
                } else {
                    rel = tag;
                }
            }
            plan.fields[h] = rel;
            console.debug(`Field mapping for "${h}":`, rel);
        });

        parentLevelHeaders.forEach((h) => {
            const exampleValue = firstRow[h];
            if (!exampleValue) {
                plan.parentFields[h] = "";
                return;
            }
            const el = findByText(exampleValue);
            if (!el) {
                plan.parentFields[h] = "";
                console.debug(`Could not find parent element for header "${h}" example "${exampleValue}"`);
                return;
            }

            const parentContainer = rowAncestor ? rowAncestor.parentElement : doc.body;
            let rel = buildRelativeSelector(parentContainer, el);
            if (!rel) {
                const tag = el.tagName.toLowerCase();
                const cls = (el.className || "").toString().trim();
                if (cls) {
                    rel = `${tag}.${cls.split(/\s+/)[0]}`;
                } else {
                    rel = tag;
                }
            }
            plan.parentFields[h] = rel;
            console.debug(`Parent field mapping for "${h}":`, rel);
        });

        console.debug("Built scraping plan:", plan);
        return plan;
    }

    // ---------- Scraping with saved plan ----------
    function scrapeWithPlan(htmlContent, scrapingPlan, keys) {
        console.debug("scrapeWithPlan called", {
            htmlLength: htmlContent ? htmlContent.length : 0,
            rowSelector: scrapingPlan && scrapingPlan.rowSelector,
            keysCount: keys ? keys.length : 0
        });
        if (!htmlContent || !scrapingPlan || !scrapingPlan.rowSelector) return [];
        const doc = createDocFromHtml(htmlContent);

        const rows = [];

        if (scrapingPlan.parentSelector && scrapingPlan.parentFields) {
            const parentEls = Array.from(doc.querySelectorAll(scrapingPlan.parentSelector));
            console.debug("Found parent elements count:", parentEls.length);

            parentEls.forEach((parentEl, parentIdx) => {
                const parentData = {};
                Object.keys(scrapingPlan.parentFields).forEach((key) => {
                    const relSel = scrapingPlan.parentFields[key];
                    if (!relSel) {
                        parentData[key] = "";
                        return;
                    }
                    let el = null;
                    try {
                        el = parentEl.querySelector(relSel);
                    } catch (e) {
                        console.debug("Parent selector query failed for", relSel);
                    }
                    const rawText = el ? el.textContent || el.src : "";
                    parentData[key] = rawText.trim();
                    console.log(parentData)
                });

                console.debug("Parent", parentIdx, "data:", parentData);

                const rowEls = Array.from(parentEl.querySelectorAll(scrapingPlan.rowSelector));
                console.debug("Found row elements in parent", parentIdx, ":", rowEls.length);

                rowEls.forEach((rowEl, idx) => {
                    const rowObj = { ...parentData };
                    let hasAnyValue = false;

                    keys.forEach((key) => {
                        if (parentData.hasOwnProperty(key)) return;

                        const relSel = scrapingPlan.fields && scrapingPlan.fields[key];
                        if (!relSel) {
                            rowObj[key] = "";
                            return;
                        }
                        let el = null;
                        try {
                            el = rowEl.querySelector(relSel);
                            console.log(relSel, el)
                        } catch (e) {
                            console.debug("Selector query failed for", relSel);
                            try {
                                const parts = relSel.split(",").map(p => p.trim()).filter(Boolean);
                                for (let p of parts) {
                                    try {
                                        const found = rowEl.querySelector(p);
                                        if (found) {
                                            el = found;
                                            break;
                                        }
                                    } catch (err) {
                                    }
                                }
                            } catch (err) {
                            }
                        }
                        const rawText = el ? el.textContent || "" : "";
                        const value = rawText.trim();
                        if (value) hasAnyValue = true;
                        rowObj[key] = value;
                    });

                    if (hasAnyValue || Object.keys(parentData).length > 0) {
                        rows.push(rowObj);
                        console.debug("Row", idx, "in parent", parentIdx, "processed");
                    }
                });
            });
        } else {
            const rowEls = Array.from(doc.querySelectorAll(scrapingPlan.rowSelector));
            console.debug("Found row elements count:", rowEls.length);
            if (!rowEls.length) return [];

            rowEls.forEach((rowEl, idx) => {
                const rowObj = {};
                let hasAnyValue = false;
                keys.forEach((key) => {
                    const relSel = scrapingPlan.fields && scrapingPlan.fields[key];
                    if (!relSel) {
                        rowObj[key] = "";
                        return;
                    }
                    let el = null;
                    try {
                        el = rowEl.querySelector(relSel);
                        console.log(relSel, el)
                    } catch (e) {
                        console.debug("Selector query failed for", relSel);
                    }
                    const rawText = el ? el.textContent || el.src : "";
                    console.log('rawText', relSel, rawText)
                    const value = rawText.trim();
                    if (value) hasAnyValue = true;
                    rowObj[key] = value;
                });
                if (hasAnyValue) {
                    rows.push(rowObj);
                }
            });
        }

        console.debug("scrapeWithPlan produced rows:", rows.length);
        return rows;
    }

    // ---------- Fallback scraping ----------
    function scrapeDataFromHtml(htmlContent, keys) {
        console.debug("scrapeDataFromHtml called; keys:", keys);
        if (!htmlContent || !keys || !keys.length) return [];
        const doc = createDocFromHtml(htmlContent);
        const allText = doc.body ? doc.body.innerText : "";
        if (!allText.trim()) return [];

        const row = {};
        keys.forEach((k) => (row[k] = ""));

        keys.forEach((k) => {
            const lower = k.toLowerCase();
            if (lower.includes("cabin") || lower.includes("type")) {
                const labelEl = doc.querySelector(".label");
                row[k] = labelEl ? labelEl.textContent.trim() : "";
            } else if (lower.includes("price") && !lower.includes("day") && !lower.includes("month")) {
                const priceEl = doc.querySelector(".price");
                row[k] = priceEl ? priceEl.textContent.trim() : "";
            } else if (lower.includes("day")) {
                const perDayEl = doc.querySelector(".perDay");
                row[k] = perDayEl ? perDayEl.textContent.trim() : "";
            } else if (lower.includes("month")) {
                const perMonthEl = doc.querySelector("[data-up-from-currency-unit-major]");
                if (perMonthEl) {
                    const parent = perMonthEl.closest("span");
                    row[k] = parent ? parent.textContent.trim() : perMonthEl.textContent.trim();
                } else {
                    row[k] = "";
                }
            }
        });

        console.debug("scrapeDataFromHtml fallback row:", row);
        return [row];
    }

    // ---------- Storage helpers ----------
    function saveStateToStorage(state) {
        console.debug("saveStateToStorage called for keys:", Object.keys(state || {}));
        return new Promise((resolve) => {
            chrome.storage.local.set(state, () => {
                console.debug("Saved state to storage (keys):", Object.keys(state || {}));
                resolve();
            });
        });
    }

    function loadStateFromStorage() {
        console.debug("loadStateFromStorage called");

        return new Promise((resolve) => {
            chrome.storage.local.get(
                ["extractedHTML", "scrapingPlan", "jsonFlow", "selectedKeys", "openaiApiKey"],
                (data) => {
                    console.debug("Loaded from storage keys:", Object.keys(data || {}));
                    resolve(data);
                }
            );
        });
    }

    function setStatus(msg, isError = false) {
        status.textContent = msg;
        status.style.color = isError ? "#b91c1c" : "#16a34a";
        console.debug("Status:", msg, "isError:", isError);
    }

    // ---------- Button handlers ----------
    extractBtn.addEventListener("click", () => {

        console.debug("extractBtn clicked");

        htmlOutput.value = "";
        csvOutput.value = "";
        htmlInfo.textContent = "";
        csvInfo.textContent = "";

        setStatus("Click an element on the page to extract HTML...");

        chrome.runtime.sendMessage({ action: "start-extract" }, (response) => {
            console.debug("start-extract response:", response);
            if (!response || response.status !== "injected") {
                setStatus("Could not start extraction. Is the tab available?", true);
            }
        });
        chrome.storage.local.remove("csvData", () => window.close());

    });

    resetBtn.addEventListener("click", async () => {
        htmlOutput.value = "";
        csvOutput.value = "";
        htmlInfo.textContent = "No data yet";
        csvInfo.textContent = "No data yet";
        jsonInfo.textContent = "No JSON data yet";
        jsonFlowTextarea.value = "";
        keysCheckboxContainer.innerHTML = '<p style="color: #888;">Extract HTML first to see available keys</p>';

        scrapingPlanJson = null;
        currentKeys = [];
        selectedKeys = [];
        userEditedJson = false;

        // Clear merge/append-related data
        tableData = [];
        baseFileHandle = null;
        mergeCount = 0; // Reset merge count

        if (baseFileInput) baseFileInput.value = ""; // Clear file input
        appendBtn.disabled = true;
        downloadFullBtn.disabled = true;

        // Update displays
        updateMergeCountDisplay();
        if (selectedFileDisplay) {
            selectedFileDisplay.textContent = "";
            selectedFileDisplay.style.display = "none";
        }

        // Clear table display
        renderAppendTable();

        // Clear all storage including file data and merge count
        chrome.storage.local.remove("baseFileHandle", () => {
            chrome.storage.local.remove([
                "htmlData",
                "csvData",
                "scrapingPlan",
                "jsonFlow",
                "selectedKeys",
                "baseFileName",
                "baseFileSize",
                "baseFileData",
                "mergeCount",
                "initialRowCount"
            ], () => {
                console.log("Storage fully cleared");
            });
        });
        chrome.storage.local.clear();


        setStatus("All data cleared", false);
        console.log("State reset: all data, merge count, and file selection cleared");
    });

    downloadHtmlBtn.addEventListener("click", () => {
        console.debug("downloadHtmlBtn clicked");
        const html = htmlOutput.value;
        if (!html.trim()) {
            setStatus("No HTML to download.", true);
            return;
        }
        const blob = new Blob([html], { type: "text/html" });
        const url = URL.createObjectURL(blob);
        chrome.downloads.download({
            url,
            filename: "extracted.html"
        });
        setStatus("HTML downloaded.");
    });

    saveCsvBtn.addEventListener("click", () => {
        console.debug("saveCsvBtn clicked");
        const csv = csvOutput.value;
        if (!csv.trim()) {
            setStatus("No CSV to save.", true);
            return;
        }
        const blob = new Blob([csv], { type: "text/csv" });
        const url = URL.createObjectURL(blob);
        chrome.downloads.download({
            url,
            filename: "data.csv"
        });
        setStatus("CSV downloaded.");
    });

    // mergeCsvBtn.addEventListener("click", () => {
    //     if (!csvOutput.value.trim()) {
    //         setStatus("No CSV available to merge.", true);
    //         return;
    //     }
    //     csvFileInput.dataset.action = "mergeOnly";
    //     csvFileInput.click();
    // });

    // mergeDownloadCsvBtn.addEventListener("click", () => {
    //     if (!csvOutput.value.trim()) {
    //         setStatus("No CSV available to merge.", true);
    //         return;
    //     }
    //     csvFileInput.dataset.action = "mergeAndDownload";
    //     csvFileInput.click();
    // });

    // Add new handler for downloading merged CSV
    // downloadMergedBtn.addEventListener("click", () => {
    //     if (!mergedCsvData.trim()) {
    //         setStatus("No merged CSV available to download.", true);
    //         return;
    //     }

    //     const blob = new Blob([mergedCsvData], { type: "text/csv" });
    //     const url = URL.createObjectURL(blob);

    //     chrome.downloads.download({
    //         url,
    //         filename: `merged_${mergeCount}_files.csv`
    //     });

    //     setStatus(`Merged CSV downloaded (${mergeCount} merges).`);
    // });

    // csvFileInput.addEventListener("change", (event) => {
    //     const file = event.target.files[0];
    //     if (!file) return;

    //     const action = csvFileInput.dataset.action || "mergeAndDownload";
    //     const reader = new FileReader();

    //     // Quote-safe CSV line parser
    //     function parseCsvLine(line) {
    //         const result = [];
    //         let current = "";
    //         let inQuotes = false;

    //         for (let i = 0; i < line.length; i++) {
    //             const char = line[i];

    //             if (char === '"' && line[i + 1] === '"') {
    //                 current += '"';
    //                 i++;
    //             } else if (char === '"') {
    //                 inQuotes = !inQuotes;
    //             } else if (char === "," && !inQuotes) {
    //                 result.push(current);
    //                 current = "";
    //             } else {
    //                 current += char;
    //             }
    //         }
    //         result.push(current);
    //         return result.map(v => v.trim());
    //     }

    //     reader.onload = () => {
    //         try {
    //             const existingText = reader.result.trim();
    //             const newCsv = csvOutput.value.trim();

    //             if (!newCsv) throw new Error("New CSV is empty");

    //             // ---- Parse existing CSV ----
    //             const existingLines = existingText.split("\n");
    //             const existingHeaders = parseCsvLine(existingLines[0]).map(h =>
    //                 h.replace(/^"|"$/g, "")
    //             );

    //             // ---- Parse new CSV ----
    //             const newLines = newCsv.split("\n");
    //             const newHeaders = parseCsvLine(newLines[0]).map(h =>
    //                 h.replace(/^"|"$/g, "")
    //             );

    //             // ---- Unified headers (preserve order) ----
    //             const allHeaders = [...new Set([...existingHeaders, ...newHeaders])];

    //             // ---- Parse new rows into objects ----
    //             const newRows = [];
    //             for (let i = 1; i < newLines.length; i++) {
    //                 if (!newLines[i].trim()) continue;

    //                 const values = parseCsvLine(newLines[i]).map(v =>
    //                     v.replace(/^"|"$/g, "")
    //                 );

    //                 const rowObj = {};
    //                 newHeaders.forEach((header, idx) => {
    //                     rowObj[header] = values[idx] || "";
    //                 });

    //                 newRows.push(rowObj);
    //             }

    //             // ---- Map rows to unified header order ----
    //             const mappedRows = newRows.map(rowObj =>
    //                 allHeaders.map(header => {
    //                     const val = rowObj[header] ?? "";
    //                     return `"${String(val).replace(/"/g, '""')}"`;
    //                 }).join(",")
    //             );

    //             // ---- Header line ----
    //             const headerLine = allHeaders.map(h => `"${h}"`).join(",");

    //             // ---- Merge logic ----
    //             let finalMergedCsv;
    //             if (mergedCsvData) {
    //                 finalMergedCsv = mergedCsvData.trim() + "\n" + mappedRows.join("\n");
    //             } else {
    //                 const existingDataRows = existingLines.slice(1);
    //                 finalMergedCsv =
    //                     headerLine + "\n" +
    //                     existingDataRows.join("\n") +
    //                     (existingDataRows.length ? "\n" : "") +
    //                     mappedRows.join("\n");
    //             }

    //             mergedCsvData = finalMergedCsv;
    //             mergeCount++;

    //             // ---- UI updates ----
    //             mergedCountDisplay.textContent = `${mergeCount} merge${mergeCount > 1 ? 's' : ''}`;
    //             mergedCountDisplay.style.display = "inline-block";
    //             downloadMergedBtn.style.display = "block";

    //             if (action === "mergeAndDownload") {
    //                 const blob = new Blob([finalMergedCsv], { type: "text/csv" });
    //                 const url = URL.createObjectURL(blob);

    //                 chrome.downloads.download({
    //                     url,
    //                     filename: `merged_${mergeCount}_files.csv`
    //                 });

    //                 setStatus(`CSV merged and downloaded successfully (${mergeCount} merges).`);
    //             } else {
    //                 setStatus(`CSV merged successfully (${mergeCount} total). Click "Download Merged CSV" when ready.`);
    //             }

    //         } catch (err) {
    //             console.error("Merge error:", err);
    //             setStatus("Merge failed: " + err.message, true);
    //         }

    //         csvFileInput.value = "";
    //     };

    //     reader.readAsText(file);
    // });

    // ---------- Convert to CSV (with API) ----------
    convertBtn.addEventListener("click", async () => {
        console.debug("convertBtn clicked");
        const htmlContent = htmlOutput.value.trim();
        if (!htmlContent) {
            setStatus("No HTML to convert.", true);
            return;
        }

        // ========== VALIDATION CHECK BEFORE CONVERSION ==========
        // Validate current JSON if exists
        if (jsonFlowTextarea.value.trim()) {
            const validation = validateAndParseJson(jsonFlowTextarea.value);

            if (!validation.valid) {
                const proceed = confirm(
                    `⚠️ JSON Validation Error!\n\n` +
                    `Error: ${validation.error}\n\n` +
                    `Click OK to fix the JSON, or Cancel to proceed with API conversion (will generate new JSON).`
                );

                if (proceed) {
                    setStatus("Please fix the JSON errors before converting.", true);
                    return;
                }
                // User chose Cancel - continue with API to generate fresh JSON
            } else {
                // Valid JSON exists - verify keys match selected checkboxes
                const jsonKeys = extractKeysFromJson(validation.data);
                const missingInJson = selectedKeys.filter(k => !jsonKeys.includes(k));
                const extraInJson = jsonKeys.filter(k => !selectedKeys.includes(k));

                if (missingInJson.length > 0) {
                    let message = "⚠️ Key Mismatch Detected!\n\n";

                    message += `❌ Selected keys NOT in JSON:\n${missingInJson.join(", ")}\n\n`;
                    message += "These keys cannot be extracted because they do not exist in the JSON.\n\n";
                    message += "Click OK to use only valid JSON keys or Cancel to abort.";

                    const userConfirmed = confirm(message);

                    if (!userConfirmed) {
                        let keepAsking = true;
                        while (keepAsking) {
                            keepAsking = !confirm(
                                "⚠️ You must accept to continue!\n\n" +
                                "Click OK to proceed using only valid JSON keys."
                            );
                        }
                    }

                    // ✅ Sync ONLY because selected keys are invalid
                    selectedKeys = selectedKeys.filter(k => jsonKeys.includes(k));
                    renderKeyCheckboxes(jsonKeys, false);
                    jsonInfo.textContent =
                        `Invalid keys removed — using ${selectedKeys.length} valid key(s)`;
                }

            }
        }
        // ========== END VALIDATION ==========

        const storedKeys = await loadStateFromStorage();
        const apiKey = (storedKeys.openaiApiKey) || (await chrome.storage.local.get(["openaiApiKey"])).openaiApiKey ||
            "";

        if (!apiKey) {
            setStatus("API key not set. Please configure it.", true);
            return;
        }

        convertBtn.disabled = true;
        convertBtn.textContent = "Converting...";

        try {
            const prompt = `
HTML:
${htmlContent}
`;
            console.debug("Sending HTML to API; html length:", htmlContent.length);

            // const response = await fetch("https://api.openai.com/v1/chat/completions", {
            //     method: "POST",
            //     headers: {
            //         Authorization: `Bearer ${apiKey}`,
            //         "Content-Type": "application/json"
            //     },
            //     body: JSON.stringify({
            //         model: "gpt-4o-mini",
            //         messages: [
            //             { role: "system", content: "You are a JSON-and-CSV extraction assistant. Output only JSON, delimiter, and CSV. For nested structures, repeat parent data in each child row." },
            //             { role: "user", content: prompt }
            //         ],
            //         temperature: 0
            //     })
            // });
            const response = await fetch("https://api.openai.com/v1/responses", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    model: "gpt-5.1-codex-mini",
                    input: [
                        {
                            role: "system",
                            content: [
                                {
                                    type: "input_text",
                                    text: `You are a JSON-and-CSV extraction assistant. Output only JSON, delimiter, and CSV. For nested structures, repeat parent data in each child row.
                                        You receive an HTML snippet that contains one or more repeating records (rows or cards).
                                        Return two outputs separated by a single line containing exactly "====" (without quotes):
                                        1) A JSON object representing a scraping plan with keys:
                                        - rowSelector: CSS selector for each repeating record (the innermost repeating element)
                                        - fields: object mapping column name -> CSS selector relative to the row
                                        - parentSelector (optional): CSS selector for the parent container if there are common fields
                                        - parentFields: (optional) object mapping column name -> CSS selector for fields that are common across multiple rows
                                        2) A CSV representation with ALL data (first line = headers, then all rows with both parent and row-specific data)
                                        3) Keep the field key names as text names for a non technical person.

                                        CRITICAL RULES FOR NESTED STRUCTURES:
                                        - Do not decide what data is to be presented or not, just present all the possible fields. SKIP the images.
                                        - Make sure you are using the correct query selector and not just guessing.
                                        - If there are nested repeating elements (e.g., cruise with multiple cabin types):
                                        - rowSelector should target the INNERMOST repeating element (e.g., .cabinType)
                                        - parentSelector should target the container that holds all related rows
                                        - parentFields should contain selectors for data that's COMMON to all child rows (e.g., cruise title, vendor, dates)
                                        = fields should contain selectors for data that VARIES per row (e.g., cabin type, price)
                                        - Each CSV row must include BOTH parent data (repeated) AND row-specific data
                                        - Extract ALL rows from the HTML

                                        Example for nested structure:
                                        {"rowSelector": ".cabinType", "parentSelector": ".cruise-card", "fields": {"cabinType": ".label", "price": ".price", "perDay": ".perDay"}, "parentFields": {"title": ".cruise-title", "vendor": ".vendor", "dates": ".dates"}}

                                        ====
                                        title,vendor,dates,cabinType,price,perDay
                                        7 Days Caribbean,Carnival,Jan 11 2026,Interior,$635,$91 per day
                                        7 Days Caribbean,Carnival,Jan 11 2026,Oceanview,$759,$108 per day
                                        7 Days Caribbean,Carnival,Jan 11 2026,Balcony,$1071,$153 per day

                                        Rules:
                                        - Include all possible columns that can be extracted from the html including links phone numbers and more
                                        - Do NOT include any additional text, only the JSON, then ==== line, then CSV
                                        - Use short, machine-friendly column names
                                        - Parent data must be repeated in every row
                                        - Exclude icons/tooltips/controls
                                        
                                        ==================================================
                                        SELECTOR PRESERVATION RULES (CRITICAL)
                                        ==================================================

                                        - If an element is identified using an attribute selector
                                        (e.g. data-name, data-testid, aria-label, role),
                                        you MUST use the exact CSS attribute selector syntax:

                                        [data-name="advisor-review-card"]

                                        - NEVER convert attribute selectors into class selectors
                                        (".advisor-review-card" is INVALID unless the class exists)

                                        - NEVER infer or invent class selectors

                                        - Prefer attribute selectors over class selectors when available

                                        - Selector text MUST appear exactly as in the HTML

                                        - This should be done for all fields and parentFields
                                        `
                                }
                            ]
                        },
                        {
                            role: "user",
                            content: [
                                {
                                    type: "input_text",
                                    text: prompt
                                }
                            ]
                        }
                    ]
                })
            });


            console.debug("API response status:", response.status);

            if (!response.ok) {
                const text = await response.text();
                console.error("API error body:", text);
                throw new Error(text || "API error");
            }


            // var data = await response.json();
            // let text = data.choices?.[0]?.message?.content || "";
            // text = text.trim();
            var data = await response.json();
            let text = (data.output[1].content[0].text) || "";
            text = text.trim();
            let mappingJson = null;
            let csv = "";

            if (text.includes("====")) {
                const parts = text.split(/\r?\n={4}\r?\n/);
                if (parts.length >= 2) {
                    const first = parts[0].trim();
                    const rest = parts.slice(1).join("\n====\n").trim();
                    try {
                        mappingJson = JSON.parse(first);
                        csv = rest;
                        console.debug("Parsed mapping JSON from AI");
                    } catch (err) {
                        console.debug("Failed to parse JSON:", err && err.message);
                        mappingJson = null;
                    }
                }
            }

            if (!mappingJson) {
                console.debug("AI didn't return mapping JSON; attempting CSV-only behavior");
                let csvCandidate = text.split("```").join("").trim();
                const lines = csvCandidate.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
                csv = lines.join("\n");
            }

            console.debug("CSV length after parsing:", csv.length);
            const headers = parseCsvHeaders(csv);
            const csvRows = parseCsvRows(csv);

            let scrapingPlanFromAI = mappingJson || null;
            if (!scrapingPlanFromAI) {
                scrapingPlanFromAI = getHardCodedPlan(htmlContent, headers);
                if (!scrapingPlanFromAI) {
                    scrapingPlanFromAI = buildScrapingPlanFromCsv(htmlContent, headers, csvRows);
                }
            }

            if (!scrapingPlanFromAI) {
                scrapingPlanFromAI = { rowSelector: "body", fields: {} };
                headers.forEach(h => (scrapingPlanFromAI.fields[h] = ""));
            }

            if (!headers.length || !csvRows.length) {
                throw new Error("Could not parse CSV from API.");
            }

            // Store JSON in background and update display
            scrapingPlanJson = scrapingPlanFromAI;
            updateJsonDisplay(scrapingPlanFromAI);

            // Extract all keys
            const allKeys = [
                ...Object.keys(scrapingPlanFromAI.parentFields || {}),
                ...Object.keys(scrapingPlanFromAI.fields || {})
            ];

            // Select all keys by default when coming from API
            selectedKeys = [...allKeys];
            renderKeyCheckboxes(allKeys, true);

            jsonInfo.textContent = `Mapping created — ${allKeys.length} keys available`;

            // Filter CSV by selected keys
            const filteredRows = csvRows.map(row => {
                const obj = {};
                selectedKeys.forEach(k => obj[k] = row[k] ?? "");
                return obj;
            });

            const csv2 = jsonToCsv(filteredRows, selectedKeys);
            csvOutput.value = csv2;
            csvInfo.textContent = `${filteredRows.length} rows, ${selectedKeys.length} columns`;

            await saveStateToStorage({
                extractedHTML: htmlContent,
                scrapingPlan: scrapingPlanFromAI,
                jsonFlow: allKeys,
                selectedKeys: selectedKeys,
                lastCsv: csv2
            });
            convertNoApiBtn.click();
            setStatus("CSV created from API and scraping plan saved.");
        } catch (err) {
            console.error("Error converting with API:", err);
            setStatus("Error converting with API: " + (err.message || String(err)), true);
        } finally {
            convertBtn.disabled = false;
            convertBtn.textContent = originalConvertBtnText;
        }
    });

    // ---------- Convert to CSV (No API) ----------
    convertNoApiBtn.addEventListener("click", async () => {
        console.debug("convertNoApiBtn clicked");
        const htmlContent = htmlOutput.value.trim();
        if (!htmlContent) {
            setStatus("No HTML to convert.", true);
            return;
        }

        // ========== VALIDATION CHECK BEFORE CONVERSION ==========
        // Must have valid JSON for No-API conversion
        if (!jsonFlowTextarea.value.trim()) {
            setStatus("No JSON mapping available. Run API conversion first or manually enter JSON.", true);
            return;
        }

        const validation = validateAndParseJson(jsonFlowTextarea.value);

        if (!validation.valid) {
            setStatus(`Cannot convert: Invalid JSON - ${validation.error}`, true);
            return;
        }

        // Valid JSON - verify keys
        const jsonKeys = extractKeysFromJson(validation.data);
        const missingInJson = selectedKeys.filter(k => !jsonKeys.includes(k));
        const extraInJson = jsonKeys.filter(k => !selectedKeys.includes(k));

        if (missingInJson.length > 0) {
            let message = "⚠️ Key Mismatch Detected!\n\n";

            message += `❌ Selected keys NOT in JSON:\n${missingInJson.join(", ")}\n\n`;
            message += "These keys cannot be extracted because they do not exist in the JSON.\n\n";
            message += "Click OK to use only valid JSON keys or Cancel to abort.";

            const userConfirmed = confirm(message);

            if (!userConfirmed) {
                let keepAsking = true;
                while (keepAsking) {
                    keepAsking = !confirm(
                        "⚠️ You must accept to continue!\n\n" +
                        "Click OK to proceed using only valid JSON keys."
                    );
                }
            }

            // ✅ Sync ONLY because selected keys are invalid
            selectedKeys = selectedKeys.filter(k => jsonKeys.includes(k));
            renderKeyCheckboxes(jsonKeys, false);
            jsonInfo.textContent =
                `Invalid keys removed — using ${selectedKeys.length} valid key(s)`;
        }


        // Use the validated JSON
        scrapingPlanJson = validation.data;
        // ========== END VALIDATION ==========


        convertNoApiBtn.disabled = true;
        convertNoApiBtn.textContent = "Converting...";

        try {
            const stored = await loadStateFromStorage();
            let savedPlan = stored.scrapingPlan || scrapingPlanJson;
            // let keys = selectedKeys.length > 0 ? selectedKeys : (stored.jsonFlow || []);
            // Always use validated & synced keys
            let keys = [...selectedKeys];
            if (!keys.length) {
                setStatus("No valid keys selected for conversion.", true);
                return;
            }



            console.debug("Using keys:", keys);

            if (!keys || !keys.length) {
                setStatus("No keys available. Run API conversion first.", true);
                return;
            }

            let rows = [];
            if (savedPlan && savedPlan.rowSelector) {
                console.debug("Scraping with saved plan");
                rows = scrapeWithPlan(htmlContent, savedPlan, keys);
            }

            if (!rows || !rows.length) {
                console.debug("Falling back to scrapeDataFromHtml");
                rows = scrapeDataFromHtml(htmlContent, keys);
            }

            if (!rows || !rows.length) {
                setStatus("No data could be scraped. Run API conversion again.", true);
                return;
            }

            const csv = jsonToCsv(rows, keys);
            csvOutput.value = csv;
            csvInfo.textContent = `${rows.length} rows, ${keys.length} columns`;

            await saveStateToStorage({
                extractedHTML: htmlContent,
                scrapingPlan: savedPlan,
                jsonFlow: keys,
                selectedKeys: selectedKeys,
                lastCsv: csv
            });

            setStatus("CSV created from saved scraping logic (No API).");
        } catch (err) {
            console.error("Error converting without API:", err);
            setStatus("Error converting without API: " + (err.message || String(err)), true);
        } finally {
            convertNoApiBtn.disabled = false;
            convertNoApiBtn.textContent = originalConvertNoApiBtnText;
        }
    });

    // ---------- Load stored state on popup open ----------
    (async () => {
        console.debug("Loading state on popup open");
        const stored = await loadStateFromStorage();

        if (stored.extractedHTML) {
            htmlOutput.value = stored.extractedHTML;
            htmlInfo.textContent = `Loaded saved HTML (${stored.extractedHTML.length} chars)`;
        }

        if (stored.lastCsv) {
            const cleanCsv = (stored.lastCsv || "").split("```").join("").trim();
            csvOutput.value = cleanCsv;
            const headers = parseCsvHeaders(cleanCsv);
            const rows = parseCsvRows(cleanCsv);
            csvInfo.textContent = `${rows.length} rows, ${headers.length} columns`;
        }

        // Restore checkbox state and JSON display
        if (stored.scrapingPlan && stored.scrapingPlan.rowSelector) {
            scrapingPlanJson = stored.scrapingPlan;

            // Update JSON display
            updateJsonDisplay(stored.scrapingPlan);

            const allKeys = [
                ...Object.keys(stored.scrapingPlan.parentFields || {}),
                ...Object.keys(stored.scrapingPlan.fields || {})
            ];

            selectedKeys = stored.selectedKeys && stored.selectedKeys.length > 0
                ? stored.selectedKeys
                : allKeys;

            renderKeyCheckboxes(allKeys, false);
            jsonInfo.textContent = `Loaded mapping — ${allKeys.length} keys available`;
        } else if (stored.jsonFlow && stored.jsonFlow.length) {
            selectedKeys = stored.selectedKeys || stored.jsonFlow;
            renderKeyCheckboxes(stored.jsonFlow, false);
            jsonInfo.textContent = `Keys: ${stored.jsonFlow.length} available`;
        }
    })();

    // ---------- Receive HTML from content.js ----------
    chrome.runtime.onMessage.addListener((message) => {
        console.debug("onMessage received:", message && message.action);
        if (!message) return;

        if (message.action === "htmlReady") {
            const html = message.html || "";
            htmlOutput.value = html;
            htmlInfo.textContent = `${html.length} characters extracted`;
            setStatus('HTML extracted. Now run "Convert to CSV" or "Convert to CSV (No API)".');
            saveStateToStorage({ extractedHTML: html });
        }

        else if (message.action === "htmlReadyParent") {
            const html = message.html || "";
            htmlOutput.value = html;
            htmlInfo.textContent = `${html.length} characters extracted (parent)`;
            setStatus('Parent HTML extracted. Now run "Convert to CSV" or "Convert to CSV (No API)".');
            saveStateToStorage({ extractedHTML: html });
        }

        else if (message.action === "highlightResult") {
            if (message.success) {
                setStatus("Page highlighted for selector.");
            } else {
                setStatus("Highlight failed or no elements found.", true);
            }
        }
    });
});
