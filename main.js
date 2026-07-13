// Preset database for Demo Mode
const PRESETS = {
  "js-callback": {
    language: "javascript",
    goal: "Refactor async network fetches and file reads to use clean promise chaining or async/await. Move away from legacy var scoping.",
    rules: "1. Never use var. Always use const/let.\n2. Do not use legacy callbacks for async operations; use async/await.\n3. Make sure all async actions catch potential errors.\n4. Avoid global variable pollution.",
    code: `var fs = require('fs');
var request = require('request');

function processUserData(userId, callback) {
  var url = 'https://api.example.com/users/' + userId;
  
  request.get(url, function(err, response, body) {
    if (err) {
      callback(err);
    } else {
      var data = JSON.parse(body);
      
      fs.readFile('./templates/profile.html', 'utf8', function(err, template) {
        if (err) {
          callback(err);
        } else {
          var rendered = template.replace('{{name}}', data.name);
          
          fs.writeFile('./output/' + userId + '.html', rendered, function(err) {
            if (err) {
              callback(err);
            } else {
              callback(null, './output/' + userId + '.html');
            }
          });
        }
      });
    }
  });
}

// Example execution
processUserData(42, function(err, path) {
  if (err) console.log("Failed: " + err);
  else console.log("Saved at " + path);
});`,
    scores: {
      readability: 3,
      structure: 4,
      maintainability: 2,
      security: 6,
      overall: 38
    },
    summary: "The code suffers from severe nesting (Callback Hell) and outdated variable declarations (`var`). The nesting makes error tracking brittle and complicates adding feature tests. Additionally, error handling is repetitive, and raw node dependencies (`request`, which is deprecated) are used instead of modern standard fetch interfaces.",
    issues: [
      {
        line: 1,
        severity: "warning",
        title: "Deprecated package dependency",
        description: "Importing legacy 'request' package. This package has been deprecated since 2020 and is no longer maintained.",
        whyItMatters: "Using unmaintained libraries can introduce unpatched security vulnerabilities and compatibility issues in newer Node runtimes."
      },
      {
        line: 4,
        severity: "critical",
        title: "Legacy Var Scoping",
        description: "Use of 'var' for variable declarations (var url, var fs, var data, var rendered).",
        whyItMatters: "Variables declared with 'var' are function-scoped and hoisted, which often leads to accidental redeclarations, variable leaks, and obscure runtime bugs. AGENTS.md rule 1 explicitly requires const/let."
      },
      {
        line: 7,
        severity: "critical",
        title: "Callback Hell (Pyramid of Doom)",
        description: "Highly nested asynchronous callbacks (fs.readFile inside request.get inside fs.writeFile).",
        whyItMatters: "Nesting asynchronous operations via callbacks degrades readability, makes it extremely difficult to track stack traces, and creates code that is highly prone to unhandled refactoring regressions."
      },
      {
        line: 31,
        severity: "warning",
        title: "Weak Error Logging",
        description: "Console.log('Failed: ' + err) ignores stack traces and proper error instrumentation.",
        whyItMatters: "Raw console outputs do not log error context in production, hiding diagnostic details needed to troubleshoot regressions or runtime failures."
      }
    ],
    regression: {
      riskLevel: "High Risk",
      backwardCompatibility: [
        "Changing processUserData from callback-based signature (userId, callback) to an async function returning a Promise is a breaking change.",
        "Existing consumer code calling processUserData(42, function(err, path) {...}) will break because the return type changes and callbacks will not fire."
      ],
      sideEffects: [
        "Replacing 'request' with native 'fetch' returns a Response object instead of direct body payload. Parsing details must be verified so parsing errors aren't introduced."
      ],
      testingPlan: [
        "Wrap the updated async/await version in a callback wrapper for legacy compatibility if you cannot update all callers at once.",
        "Implement a mockup test for processUserData using `jest.spyOn(fs, 'readFile')` to ensure file IO errors are properly caught.",
        "Assert that processUserData returns a rejected promise upon network timeout or server 500 error responses."
      ]
    },
    refactoredCode: `const fs = require('fs').promises;

/**
 * Retrieves user profile template, renders it with remote user data, and saves to file.
 * Compatible with AGENTS.md rules. Focuses on robust async exception flow.
 * @param {number|string} userId 
 * @returns {Promise<string>} Path to the rendered template
 */
async function processUserData(userId) {
  const url = \`https://api.example.com/users/\${userId}\`;

  try {
    // 1. Fetch user data with native fetch
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(\`Network error: Received status \${response.status}\`);
    }
    const data = await response.json();

    // 2. Read profile template concurrently if possible, or sequentially
    const template = await fs.readFile('./templates/profile.html', 'utf8');

    // 3. Render content
    const rendered = template.replace('{{name}}', data.name || 'User');

    // 4. Save and return path
    const outputPath = \`./output/\${userId}.html\`;
    await fs.writeFile(outputPath, rendered);

    return outputPath;
  } catch (error) {
    // Standardized logging/wrapping to prevent regression and ensure visibility
    throw new Error(\`processUserData failed for ID \${userId}: \${error.message}\`, { cause: error });
  }
}

// Example modern execution (Promise style)
processUserData(42)
  .then(path => console.log(\`Saved at \${path}\`))
  .catch(err => console.error(\`Failed: \`, err));`,
    assistantGreeting: "Hello! I've analyzed your JavaScript callback code. It was heavily nested and violated rules in our AGENTS.md regarding scopes (`var`) and callback architecture. I've restructured it using `async/await` and Promisified `fs` module functions. How can I help you adapt your tests or discuss the regression safeguards today?"
  },
  "py-security": {
    language: "python",
    goal: "Secure database lookup to prevent injection, and improve logging detail for database exceptions.",
    rules: "1. Always use parameterized queries for SQL.\n2. Never use broad exceptions ('except:'). Catch specific errors.\n3. Avoid printing raw stack traces to logs without logging configurations.",
    code: `import sqlite3

def get_user_records(db_path, search_query):
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Construct search query dynamically
    raw_sql = "SELECT * FROM users WHERE username = '" + search_query + "'"
    
    try:
      cursor.execute(raw_sql)
      records = cursor.fetchall()
      conn.close()
      return records
    except:
      print("Database error occurred while fetching user record.")
      return None

# Test call
print(get_user_records("app.db", "admin' OR 1=1 --"))`,
    scores: {
      readability: 6,
      structure: 5,
      maintainability: 5,
      security: 2,
      overall: 45
    },
    summary: "The script exhibits a critical security vulnerability: SQL Injection via raw string concatenation. It also violates basic structure rules by employing a bare 'except:' clause which swallows all exceptions (including KeyboardInterrupt and SystemExit) without returning context.",
    issues: [
      {
        line: 8,
        severity: "critical",
        title: "SQL Injection vulnerability",
        description: "Raw search_query concatenated directly into the SQL command string.",
        whyItMatters: "Attackers can pass structured SQL strings (e.g. \"' OR '1'='1\") to bypass authentication or run destructive commands like DROP TABLE."
      },
      {
        line: 10,
        severity: "critical",
        title: "Bare Exception Block",
        description: "Using 'except:' instead of catching specific exception types (like sqlite3.Error or ValueError).",
        whyItMatters: "Broad exceptions catch SystemExit, KeyboardInterrupt, and MemoryError, making it extremely difficult to terminate the script and hiding logic errors like name typos inside the try block."
      },
      {
        line: 16,
        severity: "warning",
        title: "Unsecured resource cleanup",
        description: "conn.close() inside the try block doesn't execute if an error occurs prior to that line.",
        whyItMatters: "A database error leaving connections open leads to memory exhaustion and database lock-outs over time."
      }
    ],
    regression: {
      riskLevel: "Medium Risk",
      backwardCompatibility: [
        "No breaking API signature changes. The function arguments (db_path, search_query) remain identical.",
        "Refactoring broad exceptions might expose underlying connection issues that were previously swallowed, causing callers to receive raised exceptions."
      ],
      sideEffects: [
        "Switching to parameterized statements changes how sqlite3 escapes queries. Verify that exact wildcards (e.g. LIKE '%pattern%') behave identically."
      ],
      testingPlan: [
        "Run security unit tests with inputs like \"' OR '1'='1\" and \"admin'; DROP TABLE users;\" to verify that they do not affect database structure and return empty result sets.",
        "Test connection drops: simulate locked database files and verify sqlite3.Error is properly raised/logged, and that database connection handles are closed safely."
      ]
    },
    refactoredCode: `import sqlite3
import logging

# Configure basic logging structure
logger = logging.getLogger(__name__)

def get_user_records(db_path: str, search_query: str):
    """
    Fetches user records securely using parameterized queries.
    Prevents SQL injection regressions and handles connection leaks.
    """
    conn = None
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Use parameterized query instead of string concatenation
        raw_sql = "SELECT * FROM users WHERE username = ?"
        
        cursor.execute(raw_sql, (search_query,))
        records = cursor.fetchall()
        return records
    except sqlite3.Error as e:
        logger.error(f"SQLite transaction failed for query '{search_query}': {e}", exc_info=True)
        raise RuntimeError("Database read failed due to internal error.") from e
    finally:
        # Guarantee connection cleanup to prevent locks and resource leaks
        if conn:
            conn.close()

# Test call (Safe query input)
try:
    print(get_user_records("app.db", "admin"))
except Exception as e:
    print(f"Caught Safe Error: {e}")`,
    assistantGreeting: "Hello! I've conducted the code review for this Python module. The string concatenation in the SQL command posed a major security vulnerability. I've converted it to use standard DB-API parameterization and replaced the broad `except:` statement with targeted error handling and connection cleanup inside a `finally` block. What tests would you like me to construct to guarantee this behaves correctly?"
  },
  "go-leak": {
    language: "go",
    goal: "Fix goroutine leakage and ensure proper cleanup. Add proper error validation for operations.",
    rules: "1. Never ignore returned errors (always check err != nil).\n2. Any spawned goroutine must have a clear exit path or timeout context.\n3. Close file/network resources with defer.",
    code: `package main

import (
	"fmt"
	"io/ioutil"
	"net/http"
)

func fetchAndDump(url string) string {
	ch := make(chan string)

	// Spawn task
	go func() {
		resp, _ := http.Get(url)
		body, _ := ioutil.ReadAll(resp.Body)
		ch <- string(body)
	}()

	// We might timeout or return early, leaving goroutine stuck writing to ch
	select {
	case result := <-ch:
		return result
	}
}

func main() {
	fmt.Println(fetchAndDump("https://example.com"))
}`,
    scores: {
      readability: 7,
      structure: 4,
      maintainability: 6,
      security: 7,
      overall: 60
    },
    summary: "The Go module runs a risk of leaking goroutines indefinitely. The channel `ch` is unbuffered, so if the parent routine stops listening (e.g. if you introduce a timeout select), the spawned goroutine will block forever trying to write to `ch`. Additionally, the return values from `http.Get` and `ioutil.ReadAll` are ignored, violating standard Go error handling.",
    issues: [
      {
        line: 14,
        severity: "critical",
        title: "Goroutine leak hazard",
        description: "Spawned goroutine writes to an unbuffered channel 'ch' without checking context or select timeout structures.",
        whyItMatters: "If the caller function times out or exits, the goroutine remains in memory, permanently holding file descriptors and causing CPU/memory leaks over long runs."
      },
      {
        line: 15,
        severity: "critical",
        title: "Ignored errors",
        description: "Errors from http.Get(url) and ioutil.ReadAll(resp.Body) are explicitly discarded using '_'.",
        whyItMatters: "Ignoring errors leads to nil-pointer dereferences (e.g., if resp is nil because of DNS failure, resp.Body will crash the program with a panic)."
      },
      {
        line: 16,
        severity: "warning",
        title: "Missing connection close",
        description: "resp.Body is never closed.",
        whyItMatters: "Failing to close HTTP bodies keeps underlying TCP connections active, exhausting system file descriptors under load."
      }
    ],
    regression: {
      riskLevel: "Medium Risk",
      backwardCompatibility: [
        "The interface `fetchAndDump(url string) string` returns a string. If we add context parameters, we change caller signatures.",
        "Refactoring the function signature to `fetchAndDump(ctx context.Context, url string) (string, error)` requires updating references in main.go."
      ],
      sideEffects: [
        "Adding error returns requires callers to perform check routines. Ensure regression testing checks if callers are ready to receive error types."
      ],
      testingPlan: [
        "Create a test invoking `fetchAndDump` with a mock server that takes 5 seconds to reply, and assert that the function times out after 1 second without leaving goroutines alive.",
        "Run tests using the `-race` detector flag (`go test -race ./...`) to ensure channels and resources are cleared safely across threads."
      ]
    },
    refactoredCode: `package main

import (
	"context"
	"fmt"
	"io"
	"net/http"
	"time"
)

// fetchAndDump retrieves web content with strict timeout controls
// and safe goroutine exits to prevent resource leakages.
func fetchAndDump(ctx context.Context, url string) (string, error) {
	// 1. Create a buffered channel so the writer doesn't block if we return early
	ch := make(chan string, 1)
	errCh := make(chan error, 1)

	go func() {
		// Create request attached to input context
		req, err := http.NewRequestWithContext(ctx, "GET", url, nil)
		if err != nil {
			errCh <- err
			return
		}

		resp, err := http.DefaultClient.Do(req)
		if err != nil {
			errCh <- err
			return
		}
		
		// Ensure body closes when reading completes
		defer resp.Body.Close()

		if resp.StatusCode != http.StatusOK {
			errCh <- fmt.Errorf("unexpected status: %d", resp.StatusCode)
			return
		}

		body, err := io.ReadAll(resp.Body)
		if err != nil {
			errCh <- err
			return
		}

		ch <- string(body)
	}()

	// Monitor channels or context cancellation
	select {
	case <-ctx.Done():
		return "", ctx.Err()
	case err := <-errCh:
		return "", err
	case result := <-ch:
		return result, nil
	}
}

func main() {
	// Create context with timeout
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()

	result, err := fetchAndDump(ctx, "https://example.com")
	if err != nil {
		fmt.Printf("Error: %v\\n", err)
		return
	}
	fmt.Println(result)
}`,
    assistantGreeting: "Hello! I have reviewed this Go file. The unbuffered channel block has been resolved by implementing channel buffers and request timeouts. I've also wrapped all network calls with proper error checking to avoid panics. Let's look into testing this timeout pathway next."
  }
};

// State Variables
let currentLanguage = "javascript";
let activePreset = "js-callback";
let editorCode = "";
let customGoal = "";
let customRules = "";
let reviewData = null;
let chatHistory = [];

// DOM Elements
const selectLang = document.getElementById("lang-select");
const selectPreset = document.getElementById("preset-select");
const textareaGoal = document.getElementById("goal-input");
const textareaRules = document.getElementById("rules-input");
const textareaCode = document.getElementById("code-input");
const btnClearCode = document.getElementById("btn-clear-code");
const btnReview = document.getElementById("btn-review");
const editorLineNumbers = document.getElementById("editor-line-numbers");

const welcomeScreen = document.getElementById("welcome-screen");
const loadingScreen = document.getElementById("loading-screen");
const dashboardScreen = document.getElementById("dashboard-screen");
const btnLoadQuick = document.getElementById("btn-load-quick");

const healthRing = document.getElementById("health-score-ring");
const healthVal = document.getElementById("health-score-val");
const healthStatus = document.getElementById("health-score-status");

const valReadability = document.getElementById("score-readability");
const valStructure = document.getElementById("score-structure");
const valMaintainability = document.getElementById("score-maintainability");
const valSecurity = document.getElementById("score-security");

const summaryText = document.getElementById("review-summary-text");
const issuesList = document.getElementById("issues-list");

const regressionRiskLevel = document.getElementById("regression-risk-level");
const regressionRiskIndicator = document.getElementById("regression-risk-indicator");
const valCompatRisk = document.getElementById("val-compat-risk");
const barCompatRisk = document.getElementById("bar-compat-risk");
const valSideEffects = document.getElementById("val-side-effects");
const barSideEffects = document.getElementById("bar-side-effects");
const regressionCompatList = document.getElementById("regression-compat-list");
const regressionEffectsList = document.getElementById("regression-effects-list");
const regressionTestList = document.getElementById("regression-test-list");

const annotatedLines = document.getElementById("annotated-lines");
const diffOriginal = document.getElementById("diff-original-code");
const diffRefactored = document.getElementById("diff-refactored-code");

const chatMessagesBox = document.getElementById("chat-messages-box");
const chatInput = document.getElementById("chat-input");
const btnChatSend = document.getElementById("btn-chat-send");
const quickPromptBtns = document.querySelectorAll(".quick-prompt-btn");

const settingsModal = document.getElementById("settings-modal");
const btnOpenSettings = document.getElementById("btn-open-settings");
const btnCloseSettingsModal = document.getElementById("btn-close-settings-modal");
const btnSaveSettings = document.getElementById("btn-save-settings");
const apiKeyInput = document.getElementById("setting-api-key");
const modelSelect = document.getElementById("setting-model-select");
const tempSlider = document.getElementById("setting-temp");
const tempValue = document.getElementById("val-setting-temp");
const btnToggleKeyVisibility = document.getElementById("btn-toggle-key-visibility");
const modeIndicator = document.getElementById("mode-indicator");
const modeText = document.getElementById("mode-text");

// Loading Steps Elements
const stepRules = document.getElementById("step-rules");
const stepTask = document.getElementById("step-task");
const stepBugs = document.getElementById("step-bugs");
const stepRegression = document.getElementById("step-regression");

/* ==========================================================================
   Initialization
   ========================================================================== */
function init() {
  // Load configuration from local storage
  const savedKey = localStorage.getItem("aura_api_key");
  const savedModel = localStorage.getItem("aura_model");
  const savedTemp = localStorage.getItem("aura_temp");
  
  if (savedKey) {
    apiKeyInput.value = savedKey;
    updateModeIndicator(true);
  } else {
    updateModeIndicator(false);
  }

  if (savedModel) {
    modelSelect.value = savedModel;
  }
  if (savedTemp) {
    tempSlider.value = savedTemp;
    tempValue.textContent = savedTemp;
  }

  // Load Initial Preset
  loadPreset(activePreset);
  updateEditorLineNumbers();

  // Attach Event Listeners
  selectPreset.addEventListener("change", (e) => {
    activePreset = e.target.value;
    loadPreset(activePreset);
    resetDashboardState();
  });

  selectLang.addEventListener("change", (e) => {
    currentLanguage = e.target.value;
  });

  textareaCode.addEventListener("input", () => {
    updateEditorLineNumbers();
    if (selectPreset.value !== "custom") {
      selectPreset.value = "custom";
    }
  });

  textareaCode.addEventListener("scroll", () => {
    editorLineNumbers.scrollTop = textareaCode.scrollTop;
  });

  btnClearCode.addEventListener("click", () => {
    textareaCode.value = "";
    selectPreset.value = "custom";
    updateEditorLineNumbers();
  });

  btnReview.addEventListener("click", runReviewProcess);
  btnLoadQuick.addEventListener("click", () => {
    selectPreset.value = "js-callback";
    loadPreset("js-callback");
    runReviewProcess();
  });

  // Tab switching
  const tabs = document.querySelectorAll(".tab-btn");
  tabs.forEach(tab => {
    tab.addEventListener("click", () => {
      tabs.forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      
      const targetTabId = tab.getAttribute("data-tab");
      const contents = document.querySelectorAll(".tab-content");
      contents.forEach(content => {
        content.classList.remove("active");
        if (content.id === targetTabId) {
          content.classList.add("active");
        }
      });
    });
  });

  // Chat settings
  btnChatSend.addEventListener("click", handleUserMessage);
  chatInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      handleUserMessage();
    }
  });

  quickPromptBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      chatInput.value = btn.getAttribute("data-prompt");
      handleUserMessage();
    });
  });

  // Settings Modal controls
  btnOpenSettings.addEventListener("click", () => settingsModal.classList.add("active"));
  btnCloseSettingsModal.addEventListener("click", () => settingsModal.classList.remove("active"));
  btnSaveSettings.addEventListener("click", saveSettings);
  tempSlider.addEventListener("input", (e) => tempValue.textContent = e.target.value);
  btnToggleKeyVisibility.addEventListener("click", () => {
    if (apiKeyInput.type === "password") {
      apiKeyInput.type = "text";
      btnToggleKeyVisibility.textContent = "Hide";
    } else {
      apiKeyInput.type = "password";
      btnToggleKeyVisibility.textContent = "Show";
    }
  });
}

function updateModeIndicator(isLive) {
  if (isLive) {
    modeIndicator.className = "mode-pill live-mode-active";
    modeText.textContent = "Live Mode Connected";
  } else {
    modeIndicator.className = "mode-pill demo-mode-active";
    modeText.textContent = "Demo Mode (Mock)";
  }
}

function loadPreset(key) {
  if (key === "custom") return;
  const p = PRESETS[key];
  if (!p) return;
  
  selectLang.value = p.language;
  textareaGoal.value = p.goal;
  textareaRules.value = p.rules;
  textareaCode.value = p.code;
  
  currentLanguage = p.language;
  updateEditorLineNumbers();
}

function updateEditorLineNumbers() {
  const code = textareaCode.value;
  const lines = code.split("\n");
  let numHtml = "";
  for (let i = 1; i <= Math.max(lines.length, 1); i++) {
    numHtml += `<div>${i}</div>`;
  }
  editorLineNumbers.innerHTML = numHtml;
  editorLineNumbers.scrollTop = textareaCode.scrollTop;
}

function saveSettings() {
  const key = apiKeyInput.value.trim();
  const model = modelSelect.value;
  const temp = tempSlider.value;

  if (key) {
    localStorage.setItem("aura_api_key", key);
    updateModeIndicator(true);
  } else {
    localStorage.removeItem("aura_api_key");
    updateModeIndicator(false);
  }

  localStorage.setItem("aura_model", model);
  localStorage.setItem("aura_temp", temp);

  settingsModal.classList.remove("active");
}

function resetDashboardState() {
  welcomeScreen.classList.add("active");
  loadingScreen.classList.remove("active");
  dashboardScreen.classList.remove("active");
}

/* ==========================================================================
   Review Execution
   ========================================================================== */
async function runReviewProcess() {
  const code = textareaCode.value.trim();
  const goal = textareaGoal.value.trim();
  const rules = textareaRules.value.trim();

  if (!code) {
    alert("Please provide source code to review.");
    return;
  }
  if (!goal) {
    alert("Please describe your goal or task context.");
    return;
  }

  // Hide welcome, show loading
  welcomeScreen.classList.remove("active");
  dashboardScreen.classList.remove("active");
  loadingScreen.classList.add("active");

  // Reset loading steps
  resetLoadingSteps();

  try {
    const apiKey = localStorage.getItem("aura_api_key");
    
    if (apiKey) {
      // LIVE MODE
      await runLiveReview(apiKey, code, goal, rules);
    } else {
      // DEMO MODE
      await runDemoReview(code, goal, rules);
    }
  } catch (err) {
    console.error(err);
    alert("Error during code review. Falling back to welcome screen: " + err.message);
    resetDashboardState();
  }
}

function resetLoadingSteps() {
  stepRules.className = "loading-step active";
  stepTask.className = "loading-step";
  stepBugs.className = "loading-step";
  stepRegression.className = "loading-step";
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Demo Mode review logic
async function runDemoReview(code, goal, rules) {
  // Simulate step progress triggers
  await delay(800);
  stepRules.className = "loading-step done";
  stepTask.className = "loading-step active";
  
  await delay(900);
  stepTask.className = "loading-step done";
  stepBugs.className = "loading-step active";
  
  await delay(1000);
  stepBugs.className = "loading-step done";
  stepRegression.className = "loading-step active";
  
  await delay(800);
  stepRegression.className = "loading-step done";

  // Check if standard presets are matches
  let matchingPreset = null;
  if (activePreset !== "custom") {
    matchingPreset = PRESETS[activePreset];
  } else {
    // If user pasted custom code in Demo Mode, construct a smart mock review matching variables
    matchingPreset = generateGenericMockReview(code, goal, rules);
  }

  reviewData = matchingPreset;
  renderDashboard(reviewData);

  // Transition to dashboard
  loadingScreen.classList.remove("active");
  dashboardScreen.classList.add("active");
}

function generateGenericMockReview(code, goal, rules) {
  // Quick analyzer of custom input for nice looking mock cards
  const lineCount = code.split("\n").length;
  const hasVar = code.includes("var ");
  const hasExcept = code.includes("except:") || code.includes("except ");
  const hasConsole = code.includes("console.log") || code.includes("print(");

  const securityScore = hasExcept ? 4 : (code.includes("password") || code.includes("secret") ? 3 : 7);
  const readabilityScore = lineCount > 30 ? 5 : 8;
  const structureScore = hasVar ? 4 : 8;
  const maintainabilityScore = hasConsole ? 6 : 8;
  const overallVal = Math.round((securityScore + readabilityScore + structureScore + maintainabilityScore) * 2.5);

  const parsedIssues = [];
  if (hasVar) {
    parsedIssues.push({
      line: code.split("\n").findIndex(l => l.includes("var ")) + 1,
      severity: "critical",
      title: "Use of var detected",
      description: "Code contains legacy 'var' declarations. Style guides recommend using function-scoped block declarations.",
      whyItMatters: "Block scoping (let/const) stops accidental hoisting overrides, matching requirements in your AGENTS.md settings."
    });
  }
  if (hasConsole) {
    parsedIssues.push({
      line: code.split("\n").findIndex(l => l.includes("console.log") || l.includes("print(")) + 1,
      severity: "info",
      title: "Active print logging",
      description: "Direct log-printing statements detected in core function body.",
      whyItMatters: "Logging should ideally be routed through parameterized levels (info/error) rather than raw printing to standard streams in production."
    });
  }

  return {
    scores: {
      readability: readabilityScore,
      structure: structureScore,
      maintainability: maintainabilityScore,
      security: securityScore,
      overall: overallVal
    },
    summary: `Code successfully reviewed under your goal: "${goal}". Custom AGENTS.md rules checked. The code structure contains ${lineCount} lines and was evaluated for syntax bugs and regression thresholds.`,
    issues: parsedIssues.length > 0 ? parsedIssues : [
      {
        line: 1,
        severity: "info",
        title: "Clean syntax structure",
        description: "No direct syntax anti-patterns or block guidelines were broken in your uploaded snippet.",
        whyItMatters: "Writing clean structural code cuts down on maintenance overhead and supports refactoring processes."
      }
    ],
    regression: {
      riskLevel: "Low Risk",
      backwardCompatibility: [
        "Function parameters remain matching. No breaking signature adjustments are required."
      ],
      sideEffects: [
        "Static execution bounds show no external side-effects, API calls, or socket calls."
      ],
      testingPlan: [
        "Create standard unit assertions for output expectations.",
        "Perform variable boundary checks to ensure values don't overflow constraints."
      ]
    },
    refactoredCode: `// Refactored version matching requested goal: ${goal}\n` + code,
    assistantGreeting: "Hello! I've completed a mock review of your custom snippet. While no real Gemini API key is configured, I scanned key syntax indicators. How can I help you build tests or review specific lines?"
  };
}

// Live Gemini API Review Logic
async function runLiveReview(apiKey, code, goal, rules) {
  const selectedModel = localStorage.getItem("aura_model") || "gemini-1.5-flash";
  const selectedTemp = parseFloat(localStorage.getItem("aura_temp") || "0.2");

  stepRules.className = "loading-step done";
  stepTask.className = "loading-step active";
  await delay(300);

  // System instructions + prompts
  const systemPrompt = `You are AuraReview, a highly professional AI code reviewer.
Analyze the provided code keeping in mind:
1. The developer's stated task context/goal.
2. Custom code style rules and guidelines (similar to an AGENTS.md file).
3. Regression risks: Identify how modifications can break existing callers, backward compatibility failures, thread safety, or unexpected resource locks.

You must respond strictly in JSON format. Do not wrap JSON in Markdown syntax tags like \`\`\`json. Return a single pure JSON string matching this structure exactly:
{
  "scores": {
    "readability": (Integer from 1-10),
    "structure": (Integer from 1-10),
    "maintainability": (Integer from 1-10),
    "security": (Integer from 1-10),
    "overall": (Integer from 1-100 overall health)
  },
  "summary": "Detailed 2-3 sentence markdown summary of findings.",
  "issues": [
    {
      "line": (Line number integer where issue occurs or 1 if general),
      "severity": "critical" | "warning" | "info",
      "title": "Short title of issue",
      "description": "Clear explanation of the issue and what rule it violates.",
      "whyItMatters": "Why correcting this matters for maintaining regression stability or standard operations."
    }
  ],
  "regression": {
    "riskLevel": "High Risk" | "Medium Risk" | "Low Risk",
    "backwardCompatibility": ["Detail compatibility breaking aspects or 'None'"],
    "sideEffects": ["Identify potential connection leaks, locks, execution timeouts or 'None'"],
    "testingPlan": ["List specific testing steps or code tests to run to ensure zero regression"]
  },
  "refactoredCode": "Complete refactored source code solving the goals and guidelines.",
  "assistantGreeting": "Short friendly greeting introducing yourself and summarizing what you refactored."
}`;

  const prompt = `--- DEVELOPER TASK GOAL ---
${goal}

--- CUSTOM REVIEW RULES (AGENTS.md) ---
${rules || "None provided. Use standard language conventions."}

--- SOURCE CODE TO REVIEW ---
${code}`;

  stepTask.className = "loading-step done";
  stepBugs.className = "loading-step active";

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;

  const payload = {
    contents: [
      {
        role: "user",
        parts: [
          { text: systemPrompt },
          { text: prompt }
        ]
      }
    ],
    generationConfig: {
      temperature: selectedTemp,
      responseMimeType: "application/json"
    }
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  stepBugs.className = "loading-step done";
  stepRegression.className = "loading-step active";

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Gemini API error: ${response.status} - ${errorBody}`);
  }

  const resultData = await response.json();
  stepRegression.className = "loading-step done";

  let jsonText = resultData.candidates[0].content.parts[0].text;
  
  // Clean markdown wrapping if model ignored config instructions
  if (jsonText.startsWith("```")) {
    jsonText = jsonText.replace(/^```json\s*/i, "").replace(/```$/, "").trim();
  }

  try {
    reviewData = JSON.parse(jsonText);
    renderDashboard(reviewData);
    
    // Transition to dashboard
    loadingScreen.classList.remove("active");
    dashboardScreen.classList.add("active");
  } catch (parseErr) {
    console.error("Failed to parse JSON response:", jsonText);
    throw new Error("The AI returned content that could not be parsed as structured JSON review sheets.");
  }
}

/* ==========================================================================
   Dashboard Renderer
   ========================================================================== */
function renderDashboard(data) {
  // 1. Render Health Score Circle
  const overall = data.scores.overall;
  healthVal.textContent = `${overall}%`;
  
  // Math for SVGs stroke-dasharray (circumference is 100)
  healthRing.style.strokeDasharray = `${overall}, 100`;
  
  // Set health text and colors
  if (overall >= 75) {
    healthStatus.textContent = "Healthy";
    healthStatus.className = "status-badge badge-green";
    healthRing.className.baseVal = "circle circle-green";
  } else if (overall >= 50) {
    healthStatus.textContent = "Needs Work";
    healthStatus.className = "status-badge badge-orange";
    healthRing.className.baseVal = "circle circle-orange";
  } else {
    healthStatus.textContent = "Critical Issues";
    healthStatus.className = "status-badge badge-red";
    healthRing.className.baseVal = "circle circle-red";
  }

  // 2. Render Score Metrics Cards
  valReadability.textContent = `${data.scores.readability}/10`;
  valStructure.textContent = `${data.scores.structure}/10`;
  valMaintainability.textContent = `${data.scores.maintainability}/10`;
  valSecurity.textContent = `${data.scores.security}/10`;

  // 3. Summary and Issues tab
  summaryText.innerHTML = data.summary;
  
  let issuesHtml = "";
  if (data.issues && data.issues.length > 0) {
    data.issues.forEach(issue => {
      const sevClass = `issue-${issue.severity}`;
      const badgeClass = issue.severity === "critical" ? "badge-red" : (issue.severity === "warning" ? "badge-orange" : "badge-blue");
      
      issuesHtml += `
        <div class="issue-card ${sevClass}">
          <div class="issue-header">
            <div class="issue-title-area">
              <span class="line-tag">Line ${issue.line}</span>
              <h5>${issue.title}</h5>
            </div>
            <span class="badge ${badgeClass}">${issue.severity}</span>
          </div>
          <p class="issue-desc">${issue.description}</p>
          <div class="issue-why">
            <strong>Impact on Regression:</strong> ${issue.whyItMatters}
          </div>
        </div>
      `;
    });
  } else {
    issuesHtml = "<div class='info-empty-card'>No rule violations or warnings detected. Your code matches the guidelines!</div>";
  }
  issuesList.innerHTML = issuesHtml;

  // 4. Regression Tab
  const risk = data.regression.riskLevel.toLowerCase();
  let riskClass = "risk-low";
  let fillClass = "risk-fill-low";
  let compatVal = "20%";
  let effectVal = "15%";

  if (risk.includes("high")) {
    riskClass = "risk-high";
    fillClass = "risk-fill-high";
    compatVal = "85%";
    effectVal = "75%";
  } else if (risk.includes("medium")) {
    riskClass = "risk-medium";
    fillClass = "risk-fill-medium";
    compatVal = "55%";
    effectVal = "50%";
  }

  regressionRiskLevel.textContent = data.regression.riskLevel;
  regressionRiskIndicator.className = `risk-level-badge ${riskClass}`;
  
  valCompatRisk.textContent = compatVal;
  barCompatRisk.style.width = compatVal;
  barCompatRisk.className = `bar-fill ${fillClass}`;
  
  valSideEffects.textContent = effectVal;
  barSideEffects.style.width = effectVal;
  barSideEffects.className = `bar-fill ${fillClass}`;

  // Populate lists
  regressionCompatList.innerHTML = data.regression.backwardCompatibility.map(item => `<li>${item}</li>`).join("");
  regressionEffectsList.innerHTML = data.regression.sideEffects.map(item => `<li>${item}</li>`).join("");
  regressionTestList.innerHTML = data.regression.testingPlan.map(item => `<li>${item}</li>`).join("");

  // 5. Annotated Code View Tab
  renderAnnotatedCode();

  // 6. Refactored Diff Tab
  renderDiffView();

  // 7. Initialize AI Chat messages
  chatHistory = [
    { sender: "assistant", text: data.assistantGreeting }
  ];
  renderChatMessages();
}

/* ==========================================================================
   Annotated Code Renderer
   ========================================================================== */
function renderAnnotatedCode() {
  const code = textareaCode.value;
  const lines = code.split("\n");
  const issues = reviewData.issues || [];
  
  let html = "";
  lines.forEach((lineText, index) => {
    const lineNum = index + 1;
    // Find if there are issues on this line
    const lineIssues = issues.filter(issue => issue.line === lineNum);
    
    let markerHtml = "";
    let lineClass = "";
    
    if (lineIssues.length > 0) {
      const topIssue = lineIssues[0];
      const dotColor = topIssue.severity === "critical" ? "dot-critical" : (topIssue.severity === "warning" ? "dot-warning" : "dot-info");
      lineClass = topIssue.severity === "critical" ? "line-has-issue" : "line-has-warning";
      
      markerHtml = `
        <span class="annotated-marker" data-line="${lineNum}" onclick="toggleAnnotationBubble(${lineNum})">
          <span class="annotated-marker-dot ${dotColor}"></span>
        </span>
      `;
    } else {
      markerHtml = `<span class="annotated-marker"></span>`;
    }

    // Escape code text
    const escapedCode = escapeHtml(lineText) || " ";

    html += `<div class="annotated-line-container" id="annotated-line-wrap-${lineNum}"><div class="annotated-line ${lineClass}"><span class="annotated-num">${lineNum}</span>${markerHtml}<span class="annotated-text">${escapedCode}</span></div></div>`;
  });
  
  annotatedLines.innerHTML = html;
}

// Exposed globally to trigger annotation dropdowns
window.toggleAnnotationBubble = function(lineNum) {
  const container = document.getElementById(`annotated-line-wrap-${lineNum}`);
  if (!container) return;

  const existingBubble = container.querySelector(".annotation-bubble");
  if (existingBubble) {
    existingBubble.remove();
    return;
  }

  // Remove other open bubbles to keep it clean
  document.querySelectorAll(".annotation-bubble").forEach(b => b.remove());

  // Filter issues for this line
  const lineIssues = reviewData.issues.filter(issue => issue.line === lineNum);
  if (lineIssues.length === 0) return;

  const issue = lineIssues[0];
  const severityBadge = issue.severity === "critical" ? "badge-red" : (issue.severity === "warning" ? "badge-orange" : "badge-blue");

  const bubble = document.createElement("div");
  bubble.className = "annotation-bubble";
  bubble.innerHTML = `
    <div class="bubble-header">
      <span class="bubble-title">${issue.title}</span>
      <span class="badge ${severityBadge}">${issue.severity}</span>
    </div>
    <div class="bubble-desc">${issue.description}</div>
    <div class="issue-why" style="margin-top: 8px; padding: 6px 10px; font-size: 0.72rem;">
      <strong>Regression Safety:</strong> ${issue.whyItMatters}
    </div>
  `;

  container.appendChild(bubble);
};

/* ==========================================================================
   Side-by-Side Diff Renderer
   ========================================================================== */
function renderDiffView() {
  const originalCode = textareaCode.value;
  const refactoredCode = reviewData.refactoredCode;

  const origLines = originalCode.split("\n");
  const refactoredLines = refactoredCode.split("\n");

  // Basic line-by-line diff mapping
  let origHtml = "";
  let refactoredHtml = "";

  const maxLines = Math.max(origLines.length, refactoredLines.length);

  // For this visual prototype diff, we compare line structures.
  // Real diffs use Myers diff algorithms, but since we are demonstrating clean, structured before/afters,
  // we align lines or do a line comparison where deleted lines exist on the left and new lines on the right.
  // To keep implementation bugs to zero, we render both panels line-by-line.
  // If lines are identical, they remain default.
  // If lines differ, we mark them as removed/added.
  for (let i = 0; i < maxLines; i++) {
    const origText = origLines[i] !== undefined ? origLines[i] : null;
    const refText = refactoredLines[i] !== undefined ? refactoredLines[i] : null;

    if (origText !== null && refText !== null) {
      if (origText.trim() === refText.trim()) {
        // Equal line
        origHtml += `<div class="diff-line"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(origText) || " "}</span></div>`;
        refactoredHtml += `<div class="diff-line"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(refText) || " "}</span></div>`;
      } else {
        // Modified line
        origHtml += `<div class="diff-line diff-removed"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(origText) || " "}</span></div>`;
        refactoredHtml += `<div class="diff-line diff-added"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(refText) || " "}</span></div>`;
      }
    } else if (origText !== null) {
      // Left has text, right is blank (deleted)
      origHtml += `<div class="diff-line diff-removed"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(origText) || " "}</span></div>`;
      refactoredHtml += `<div class="diff-line diff-empty"><span class="diff-line-num">&nbsp;</span><span class="diff-line-text">&nbsp;</span></div>`;
    } else if (refText !== null) {
      // Right has text, left is blank (added)
      origHtml += `<div class="diff-line diff-empty"><span class="diff-line-num">&nbsp;</span><span class="diff-line-text">&nbsp;</span></div>`;
      refactoredHtml += `<div class="diff-line diff-added"><span class="diff-line-num">${i+1}</span><span class="diff-line-text">${escapeHtml(refText) || " "}</span></div>`;
    }
  }

  diffOriginal.innerHTML = origHtml;
  diffRefactored.innerHTML = refactoredHtml;
}

/* ==========================================================================
   AI Pair Chat Handler
   ========================================================================== */
function renderChatMessages() {
  let html = "";
  chatHistory.forEach(msg => {
    const isAssistant = msg.sender === "assistant";
    const msgClass = isAssistant ? "msg-assistant" : "msg-user";
    const headerLabel = isAssistant ? "AuraReview Bot" : "You (Developer)";
    
    // Parse simple triple-backtick markdown blocks inside chat messages
    const formattedText = parseMarkdownInChat(msg.text);

    html += `
      <div class="chat-msg ${msgClass}">
        <span class="chat-msg-header">${headerLabel}</span>
        <div class="chat-msg-body">${formattedText}</div>
      </div>
    `;
  });
  chatMessagesBox.innerHTML = html;
  chatMessagesBox.scrollTop = chatMessagesBox.scrollHeight;
}

function handleUserMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  chatHistory.push({ sender: "user", text: text });
  chatInput.value = "";
  renderChatMessages();

  // Trigger loading placeholder response
  const loadingMsgIndex = chatHistory.length;
  chatHistory.push({ sender: "assistant", text: "..." });
  renderChatMessages();

  const apiKey = localStorage.getItem("aura_api_key");
  if (apiKey) {
    // Call Live Gemini API
    callLiveChatAPI(apiKey, text, loadingMsgIndex);
  } else {
    // Fallback Mock Chat responses
    setTimeout(() => {
      const mockResponse = getMockChatResponse(text);
      chatHistory[loadingMsgIndex] = { sender: "assistant", text: mockResponse };
      renderChatMessages();
    }, 1000);
  }
}

async function callLiveChatAPI(apiKey, userText, loadingMsgIndex) {
  const selectedModel = localStorage.getItem("aura_model") || "gemini-1.5-flash";
  const selectedTemp = parseFloat(localStorage.getItem("aura_temp") || "0.2");

  const chatSessionHistory = chatHistory.slice(0, loadingMsgIndex).map(msg => ({
    role: msg.sender === "user" ? "user" : "model",
    parts: [{ text: msg.text }]
  }));

  // Context injection
  const contextInstruction = `You are AuraReview, pair programming with the user. You reviewed this code earlier:
--- ORIGINAL CODE ---
${textareaCode.value}

--- REFACTORED CODE ---
${reviewData.refactoredCode}

Provide a concise, helpful answer matching the developer's request. Keep code blocks short and clearly formatted.`;

  // Prepend context to first message or prompt structure
  chatSessionHistory.unshift({
    role: "user",
    parts: [{ text: contextInstruction }]
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKey}`;

  try {
    const payload = {
      contents: chatSessionHistory,
      generationConfig: {
        temperature: selectedTemp
      }
    };

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`API failed: ${response.status}`);
    }

    const data = await response.json();
    const reply = data.candidates[0].content.parts[0].text;

    chatHistory[loadingMsgIndex] = { sender: "assistant", text: reply };
    renderChatMessages();
  } catch (err) {
    chatHistory[loadingMsgIndex] = { 
      sender: "assistant", 
      text: `Error calling Gemini: ${err.message}. Please verify your network connection and API key configuration.` 
    };
    renderChatMessages();
  }
}

function getMockChatResponse(userText) {
  const t = userText.toLowerCase();
  if (t.includes("test")) {
    if (currentLanguage === "javascript") {
      return `Here is a Jest regression unit test suite for the refactored JavaScript code to verify logic matches:

\`\`\`javascript
const { processUserData } = require('./userProcessor');
const fs = require('fs').promises;

jest.mock('fs', () => ({
  promises: {
    readFile: jest.fn(),
    writeFile: jest.fn()
  }
}));

describe('processUserData regression assertions', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  test('successfully fetches, renders and writes data', async () => {
    // Mock network fetch response
    global.fetch.mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({ name: 'Alex' })
    });
    
    // Mock template reading
    fs.readFile.mockResolvedValue('Profile: {{name}}');
    fs.writeFile.mockResolvedValue(true);

    const result = await processUserData(42);
    expect(result).toBe('./output/42.html');
    expect(fs.writeFile).toHaveBeenCalledWith('./output/42.html', 'Profile: Alex');
  });

  test('fails gracefully on network fetch rejection', async () => {
    global.fetch.mockResolvedValue({ ok: false, status: 500 });
    
    await expect(processUserData(42)).rejects.toThrow('Network error: Received status 500');
  });
});
\`\`\``;
    } else if (currentLanguage === "python") {
      return `Here is a regression unit test suite using python's built-in \`unittest\` and \`mock\` tools:

\`\`\`python
import unittest
from unittest.mock import patch, MagicMock
import sqlite3
from user_db import get_user_records

class TestDatabaseRegression(unittest.TestCase):
    @patch('sqlite3.connect')
    def test_safe_parameterized_query(self, mock_connect):
        mock_conn = MagicMock()
        mock_cursor = MagicMock()
        mock_connect.return_value = mock_conn
        mock_conn.cursor.return_value = mock_cursor
        mock_cursor.fetchall.return_value = [("admin", "Admin User")]

        # Act
        result = get_user_records("dummy.db", "admin")

        # Assert query used parameterization (?,) instead of raw formatting
        mock_cursor.execute.assert_called_once_with(
            "SELECT * FROM users WHERE username = ?", ("admin",)
        )
        self.assertEqual(result, [("admin", "Admin User")])
        mock_conn.close.assert_called_once()
        
    @patch('sqlite3.connect')
    def test_database_error_raising(self, mock_connect):
        mock_connect.side_effect = sqlite3.Error("Disk full")
        
        with self.assertRaises(RuntimeError):
            get_user_records("dummy.db", "admin")
\`\`\``;
    } else {
      return `Here is a Go testing script to verify channel buffers are set and prevent regression locks:

\`\`\`go
package main

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestFetchAndDumpTimeout(t *testing.T) {
	// Start local test server that blocks
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		time.Sleep(3 * time.Second) // Block longer than timeout
		w.Write([]byte("slow body"))
	}))
	defer srv.Close()

	ctx, cancel := context.WithTimeout(context.Background(), 500*time.Millisecond)
	defer cancel()

	_, err := fetchAndDump(ctx, srv.URL)
	if err == nil {
		t.Fatal("expected function to time out, got nil error")
	}

	if err != context.DeadlineExceeded {
		t.Errorf("expected error %v, got %v", context.DeadlineExceeded, err)
	}
}
\`\`\``;
    }
  }

  if (t.includes("rule") || t.includes("agent")) {
    return `The refactored code complies with the following AGENTS.md rules:
1. **No var variables**: All block bindings in Javascript utilize \`const\` (for immutable reference files/handlers) or \`let\` (for dynamic scopes).
2. **Proper Error Catch Pathways**: The process catches error triggers using native \`try {} catch (e) {}\` statements, logging full exception trees instead of silent fails.
3. **No Direct callbacks**: Callback routing is replaced by clean Promise returns that callers can chain using modern async execution.`;
  }

  if (t.includes("regression")) {
    return `To protect against regressions after this refactoring:
- **For Javascript**: Since callback parameters are removed, double check all callers of \`processUserData\`. If updating callers isn't possible, introduce this compatibility wrapper:
  \`\`\`javascript
  // Legacy callback adapter wrapper
  function processUserDataCallbackCompat(userId, callback) {
    processUserData(userId)
      .then(path => callback(null, path))
      .catch(err => callback(err));
  }
  \`\`\`
- **Run the regression test suites** provided (type "Generate regression unit tests" to see code).
- Monitor system process files and CPU threads for leaks under load tests.`;
  }

  return "I can help explain structural improvements, review guidelines compliance, or write unit tests. Ask me about 'regression steps', 'AGENTS.md compliance', or 'write tests'!";
}

/* ==========================================================================
   Utility Helpers
   ========================================================================== */
function escapeHtml(text) {
  if (!text) return "";
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function parseMarkdownInChat(text) {
  // Simple regex parser for ```code blocks``` in chat
  const escaped = escapeHtml(text);
  
  // Format code blocks
  const codeBlockRegex = /&quot;&quot;&quot;(\w*)\n([\s\S]*?)&quot;&quot;&quot;|```(\w*)\n([\s\S]*?)```/g;
  let formatted = escaped.replace(codeBlockRegex, (match, p1, p2, p3, p4) => {
    const lang = p1 || p3 || "";
    const code = p2 || p4 || "";
    return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
  });

  // Format bold tags
  formatted = formatted.replace(/\*\*([\s\S]*?)\*\*/g, "<strong>$1</strong>");

  // Format line breaks
  formatted = formatted.replace(/\n/g, "<br>");

  return formatted;
}

// Start App
window.addEventListener("DOMContentLoaded", init);
