# RuntimeGuard
### A Web-Based Simulator to Control a Faulty Program and Save Evidence

RuntimeGuard is an Operating Systems project that simulates how a faulty program can be monitored, controlled, and investigated without immediately losing important process information.

Instead of terminating a program as soon as it exceeds a resource limit, RuntimeGuard freezes it first, captures its process tree and resource usage, and then allows it to be stopped or resumed once.

## How It Works

**Start → Monitor → Detect Violation → Freeze → Save Evidence → Stop / Resume → Generate Report**

The simulator monitors programs at 500 ms intervals and checks four resource limits:

- **CPU Usage** – Detects excessive CPU consumption.
- **Memory Usage** – Detects memory limit violations.
- **Process Count** – Identifies excessive child processes.
- **Execution Time** – Detects programs that run beyond their allowed time.

When a violation occurs, RuntimeGuard freezes the program and records its process information before taking action.

## Key Features

- Configurable resource limits and response modes.
- Five simulated test programs covering normal execution and different failure scenarios.
- Process tree visualization with PID, parent PID, process name, and state.
- Freeze-before-termination evidence collection.
- Stop or resume-once response policy. A second violation after resuming results in termination.
- Automatic execution and incident report generation.
- Download and reload previously saved reports.

## Test Scenarios

| Program | Scenario | Expected Outcome |
|---|---|---|
| `p normal` | Normal execution | Normal exit |
| `p cpu` | CPU limit exceeded | Resume once, then terminate |
| `p mem` | Memory limit exceeded | Terminate |
| `p pids` | Process count exceeded | Terminate |
| `p time` | Execution time exceeded | Terminate |

## Project Structure

- `OS Project Interface/`
  - `index.html` – Interface structure
  - `style.css` – Layout and styling
  - `script.js` – Simulation logic, monitoring, detection, and reporting
- `OS_overleaf.pdf` – Final project report, implementation details, test results, screenshots, and source code appendix.
- `OS PRESENTATION.pptx` – Project presentation.
- `RuntimeGuard_OS_Viva_Guide.pdf` – Viva preparation guide.
- `RuntimeGuard_Final_Script.pdf` – Presentation script.

## Running the Project

No installation or additional dependencies are required.

1. Clone or download this repository.
2. Open the `OS Project Interface` folder.
3. Open `index.html` in a modern web browser.
4. Select a test program, configure its limits, and start the simulation.
5. Explore the monitoring dashboard, process evidence, and generated reports.

## Technologies

HTML · CSS · JavaScript

## Note

RuntimeGuard is a browser-based simulation. It uses deterministic sample values to model process behaviour and resource monitoring rather than controlling actual operating-system processes.

---

**Developed by:** Mishal Qadir and Bisma Sahar  
**Course:** Operating Systems (SEN-205)  
**Department of Computer Science, Bahria University Islamabad**  
**December 2026
