const $ = (id) => document.getElementById(id);

const testProgramSelect = $("testProgramSelect");
const cpuLimitInput = $("cpuLimitInput");
const memLimitInput = $("memLimitInput");
const pidsLimitInput = $("pidsLimitInput");
const timeLimitInput = $("timeLimitInput");
const responseModeSelect = $("responseModeSelect");
const cliCommandText = $("cliCommandText");

const startBtn = $("startBtn");
const resetBtn = $("resetBtn");
const downloadReportBtn = $("downloadReportBtn");
const reportFileInput = $("reportFileInput");

const systemStatusBadge = $("systemStatusBadge");
const cpuMetric = $("cpuMetric");
const memMetric = $("memMetric");
const pidsMetric = $("pidsMetric");
const timeMetric = $("timeMetric");

const cpuCapText = $("cpuCapText");
const memCapText = $("memCapText");
const pidsCapText = $("pidsCapText");
const timeCapText = $("timeCapText");

const consoleOutput = $("consoleOutput");
const processTreeOutput = $("processTreeOutput");
const finalReportOutput = $("finalReportOutput");

const limitInputs = [cpuLimitInput, memLimitInput, pidsLimitInput, timeLimitInput];

let monitorInterval = null;
let latestReportFilename = "report.txt";
let latestReportContent = "";

function getTimeString() {
    return new Date().toTimeString().split(" ")[0];
}

function setStatus(text, className) {
    systemStatusBadge.textContent = "STATUS: " + text;
    systemStatusBadge.className = "status-badge " + className;
}

function highlightStep(activeId) {
    ["stepStart", "stepMonitor", "stepFreeze", "stepAction", "stepReport"].forEach(id => {
        $(id).classList.remove("active");
    });
    if (activeId) $(activeId).classList.add("active");
}

// Run ke dauran settings lock, taake beech mein value badal na sake
function setControlsLocked(locked) {
    [testProgramSelect, responseModeSelect, reportFileInput, startBtn, ...limitInputs]
        .forEach(el => { el.disabled = locked; });
}

function updateCliPreview() {
    const cpu = cpuLimitInput.value;
    const mem = memLimitInput.value;
    const pids = pidsLimitInput.value;
    const time = timeLimitInput.value;

    cliCommandText.textContent =
        `sudo ./guard ${cpu} ${mem} ${pids} ${time} ${responseModeSelect.value} ${testProgramSelect.value}`;
    cpuCapText.textContent = `Limit: ${cpu}%`;
    memCapText.textContent = `Limit: ${mem} MB`;
    pidsCapText.textContent = `Limit: ${pids}`;
    timeCapText.textContent = `Limit: ${time}s`;
}

const presets = {
    p_normal: [80, 200, 10, 10, "stop"],
    p_cpu:    [30, 200, 10, 10, "resume"],
    p_mem:    [80, 30, 10, 10, "stop"],
    p_pids:   [80, 200, 4, 10, "stop"],
    p_time:   [80, 200, 10, 2, "stop"]
};

testProgramSelect.addEventListener("change", () => {
    const key = Object.keys(presets).find(k => testProgramSelect.value.includes(k));
    if (key) {
        const [cpu, mem, pids, time, mode] = presets[key];
        cpuLimitInput.value = cpu;
        memLimitInput.value = mem;
        pidsLimitInput.value = pids;
        timeLimitInput.value = time;
        responseModeSelect.value = mode;
    }
    updateCliPreview();
});

[...limitInputs, responseModeSelect].forEach(el => {
    el.addEventListener("input", updateCliPreview);
});

function appendLog(line) {
    consoleOutput.textContent += "\n" + line;
    consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

function buildProcessTreeText(programPath, pidCount, stateChar, guardPid) {
    const binaryName = programPath.split("/").pop();
    const basePid = guardPid + 1;
    const lines = [];
    for (let i = 0; i < pidCount; i++) {
        const parentPid = (i === 0) ? guardPid : basePid;
        lines.push(`PID ${basePid + i} (PPID ${parentPid}, name ${binaryName}, state ${stateChar})`);
    }
    return lines.join("\n");
}

function startSimulation() {
    // Khali, 0 ya negative limit par run shuru nahi hoga
    const invalid = limitInputs.find(el => !(Number(el.value) > 0));
    if (invalid) {
        consoleOutput.textContent = "Error: every limit must be a number greater than 0.";
        invalid.focus();
        return;
    }
    clearInterval(monitorInterval);

    const programPath = testProgramSelect.value;
    const cpuLimit = Number(cpuLimitInput.value);
    const memLimit = Number(memLimitInput.value);
    const pidsLimit = Math.floor(Number(pidsLimitInput.value));
    const timeLimit = Number(timeLimitInput.value);
    const responseMode = responseModeSelect.value;
    const guardPid = 2000 + Math.floor(Math.random() * 7000);

    let elapsedSeconds = 0;
    let currentCpu = 0;
    let currentMem = 0.25;
    let currentPids = 1;
    let hasResumedOnce = false;
    let tickCount = 0;

    consoleOutput.textContent = `[${getTimeString()}] Created cgroup /sys/fs/cgroup/runtimeguard_${guardPid}`;
    appendLog(`[${getTimeString()}] Set cpu.max (+20% buffer), memory.max (+20MB buffer), pids.max (+5 buffer)`);
    appendLog(`[${getTimeString()}] Forked & executed ${programPath}`);

    cpuMetric.textContent = "0%";
    memMetric.textContent = "0.00 MB";
    pidsMetric.textContent = "0";
    timeMetric.textContent = "0.0s";
    processTreeOutput.textContent = "Monitoring active... awaiting violation or completion.";
    finalReportOutput.textContent = "Running...";
    downloadReportBtn.disabled = true;
    setControlsLocked(true);
    setStatus("RUNNING", "running");
    highlightStep("stepStart");

    monitorInterval = setInterval(() => {
        tickCount += 1;
        elapsedSeconds = tickCount * 0.5;
        highlightStep("stepMonitor");

        if (programPath.includes("p_normal")) {
            currentCpu = 0; currentMem = 0.5; currentPids = 1;
        } else if (programPath.includes("p_cpu")) {
            // cpu.max buffer ke andar, is liye usage limit se upar ja sakti hai
            currentCpu = Math.min(100, Math.round(cpuLimit) + (tickCount % 4 === 0 ? 14 : 12));
            currentMem = 0.25; currentPids = 1;
        } else if (programPath.includes("p_mem")) {
            currentCpu = 12;
            currentMem = Math.min(memLimit + 20, currentMem + 10);
            currentPids = 1;
        } else if (programPath.includes("p_pids")) {
            currentCpu = 0; currentMem = 1.0;
            currentPids = Math.min(pidsLimit + 1, tickCount + 1);
        } else if (programPath.includes("p_time")) {
            currentCpu = 0; currentMem = 0.25; currentPids = 1;
        }

        cpuMetric.textContent = `${currentCpu}%`;
        memMetric.textContent = `${currentMem.toFixed(2)} MB`;
        pidsMetric.textContent = `${currentPids}`;
        timeMetric.textContent = `${elapsedSeconds.toFixed(1)}s`;

        appendLog(`[${getTimeString()}] CPU=${currentCpu}% MEM=${currentMem.toFixed(2)}MB PIDS=${currentPids}`);

        // Same order as guard.cpp
        let reason = "";
        if (elapsedSeconds > timeLimit) reason = "TIME_LIMIT";
        else if (currentCpu > cpuLimit) reason = "CPU_LIMIT";
        else if (currentMem > memLimit) reason = "MEM_LIMIT";
        else if (currentPids > pidsLimit) reason = "PIDS_LIMIT";

        const stateChar = programPath.includes("p_cpu") ? "R" : "S";

        if (reason === "") {
            if (programPath.includes("p_normal") && elapsedSeconds >= 2) {
                clearInterval(monitorInterval);
                const tree = buildProcessTreeText(programPath, 1, "S", guardPid);
                processTreeOutput.textContent = tree;
                finishRun(programPath, false, "NONE", "", "NORMAL_EXIT", currentCpu, currentMem, 1, tree);
            }
            return;
        }

        const detectTime = getTimeString();
        highlightStep("stepFreeze");
        setStatus("FROZEN (EVIDENCE SAVED)", "frozen");
        appendLog(`Violation: ${reason} | Frozen at: ${detectTime}`);
        // Evidence freeze confirm hone ke BAAD (FR-08)
        const tree = buildProcessTreeText(programPath, currentPids, stateChar, guardPid);
        processTreeOutput.textContent = `Confirmed cgroup.events -> frozen 1\n\n${tree}`;

        highlightStep("stepAction");
        if (responseMode === "resume" && !hasResumedOnce) {
            hasResumedOnce = true;
            appendLog("Resumed once... (cgroup.freeze=0, SIGCONT sent)");
            setStatus("RESUMED ONCE", "running");
            return;
        }

        clearInterval(monitorInterval);
        const action = hasResumedOnce ? "KILLED_AFTER_RESUME" : "KILLED";
        appendLog(`Sent SIGTERM -> 200ms -> SIGKILL | Action: ${action}`);
        finishRun(programPath, true, reason, detectTime, action, currentCpu, currentMem, currentPids, tree);
    }, 500);
}

function finishRun(programPath, isViolation, reason, detectTime, action, cpu, mem, pids, tree) {
    highlightStep("stepReport");
    const epoch = Math.floor(Date.now() / 1000);
    latestReportFilename = (isViolation ? "incident_" : "run_") + epoch + ".txt";

    const lines = [`Program: ${programPath}`, `Violation: ${reason}`];
    if (isViolation) lines.push(`Detected: ${detectTime} | Frozen: ${detectTime}`);
    lines.push(`Action: ${action}`);
    lines.push(`CPU: ${cpu}% | MEM: ${mem.toFixed(2)}MB | PIDS: ${pids}`);
    lines.push(`Process Tree:\n${tree}`);

    latestReportContent = lines.join("\n");
    finalReportOutput.textContent = latestReportContent;
    downloadReportBtn.disabled = false;
    setControlsLocked(false);

    appendLog(`Saved report: reports/${latestReportFilename} (chmod 0600)`);
    appendLog("Cleaned up cgroup directory.");

    if (isViolation) setStatus(action, "killed");
    else setStatus("NORMAL EXIT", "normal");
}

startBtn.addEventListener("click", startSimulation);

resetBtn.addEventListener("click", () => {
    clearInterval(monitorInterval);
    setControlsLocked(false);
    downloadReportBtn.disabled = true;
    latestReportContent = "";
    cpuMetric.textContent = "0%";
    memMetric.textContent = "0.00 MB";
    pidsMetric.textContent = "0";
    timeMetric.textContent = "0.0s";
    consoleOutput.textContent = 'Ready. Select parameters and click "Start RuntimeGuard".';
    processTreeOutput.textContent = "No evidence captured yet.";
    finalReportOutput.textContent = "Report will appear here after execution completes...";
    setStatus("IDLE", "");
    highlightStep("stepStart");
});

downloadReportBtn.addEventListener("click", () => {
    const blob = new Blob([latestReportContent], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = latestReportFilename;
    link.click();
    URL.revokeObjectURL(url);
});

// Load real report file generated by C++ guard
reportFileInput.addEventListener("change", (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const text = e.target.result;
        latestReportFilename = file.name;
        latestReportContent = text;
        finalReportOutput.textContent = text;
        downloadReportBtn.disabled = false;

        const treeIndex = text.indexOf("Process Tree:");
        processTreeOutput.textContent =
            treeIndex !== -1 ? text.slice(treeIndex) : "No process tree in this report.";
        appendLog(`[Loaded Real Report] ${file.name}`);
        setStatus("LOADED REAL REPORT", "normal");
        reportFileInput.value = ""; // same file dobara load ho sake
    };
    reader.readAsText(file);
});

updateCliPreview();