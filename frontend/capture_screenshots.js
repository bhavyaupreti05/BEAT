import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';

const ARTIFACT_DIR = 'C:\\Users\\bhavy\\.gemini\\antigravity\\brain\\f9a3e6ce-75a8-4391-857b-2466ba3f0d14';
const REPORTS_DIR = path.resolve('..', 'ml', 'reports');

async function capture() {
  console.log('Launching browser for end-to-end verification...');
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });

  // 1. Navigate to Frontend
  console.log('Navigating to http://localhost:5173...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 15000 });

  // 2. Click "High Risk Sample" preset button
  console.log('Clicking "High Risk Sample" preset...');
  const highRiskBtn = await page.waitForSelector('button::-p-text(High Risk Sample)');
  if (highRiskBtn) {
    await highRiskBtn.click();
  }
  await new Promise(r => setTimeout(r, 600));

  // Screenshot 1: Intake Form
  const path1 = path.join(ARTIFACT_DIR, 'screenshot_intake_form.png');
  await page.screenshot({ path: path1, fullPage: true });
  console.log('Saved screenshot 1:', path1);
  fs.copyFileSync(path1, path.join(REPORTS_DIR, 'screenshot_intake_form.png'));

  // 3. Click "Compute Risk Prediction"
  console.log('Submitting clinical intake form...');
  const submitBtn = await page.waitForSelector('button[type="submit"]');
  await submitBtn.click();

  // 4. Wait for Result View
  console.log('Waiting for prediction result and risk meter...');
  await page.waitForSelector('text/Cardiac Risk Probability', { timeout: 10000 });
  await new Promise(r => setTimeout(r, 1000)); // wait for gauge animation

  // Screenshot 2: Prediction Results View
  const path2 = path.join(ARTIFACT_DIR, 'screenshot_prediction_results.png');
  await page.screenshot({ path: path2, fullPage: true });
  console.log('Saved screenshot 2:', path2);
  fs.copyFileSync(path2, path.join(REPORTS_DIR, 'screenshot_prediction_results.png'));

  // 5. Click "Assessment History" Tab
  console.log('Navigating to Assessment History tab...');
  const historyTab = await page.waitForSelector('button::-p-text(Assessment History)');
  await historyTab.click();
  await new Promise(r => setTimeout(r, 800));

  // Screenshot 3: History Table View
  const path3 = path.join(ARTIFACT_DIR, 'screenshot_history_table.png');
  await page.screenshot({ path: path3, fullPage: true });
  console.log('Saved screenshot 3:', path3);
  fs.copyFileSync(path3, path.join(REPORTS_DIR, 'screenshot_history_table.png'));

  await browser.close();
  console.log('End-to-end verification and screenshot capture complete!');
}

capture().catch(err => {
  console.error('Error during capture:', err);
  process.exit(1);
});
