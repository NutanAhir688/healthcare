import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.join(__dirname, 'AEIOU_Screenshots');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir);
}

(async () => {
  console.log('Launching browser...');
  const browser = await puppeteer.launch({ headless: 'new' });
  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    console.log('Logging in as User (Patient)...');
    await page.goto('http://localhost:8080/login');
    await page.waitForSelector('input[type="email"]');
    await page.type('input[type="email"]', 'priya.sharma@healthtrack.com');
    await page.type('input[type="password"]', 'Patient@123');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click('button[type="submit"]')
    ]);
    await new Promise(r => setTimeout(r, 2000));
    
    console.log('Capturing E - Environments...');
    await page.goto('http://localhost:8080/dashboard', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(outDir, 'E_Environments_Dashboard.png'), fullPage: true });

    console.log('Capturing A - Activities...');
    await page.goto('http://localhost:8080/activity', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(outDir, 'A_Activities_ActivityPage.png'), fullPage: true });

    console.log('Capturing I - Interactions...');
    await page.goto('http://localhost:8080/doctor/connections', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(outDir, 'I_Interactions_DoctorConnections.png'), fullPage: true });

    console.log('Capturing O - Objects...');
    await page.goto('http://localhost:8080/medical-reports', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(outDir, 'O_Objects_MedicalReports.png'), fullPage: true });

    console.log('Logging out and connecting as Admin...');
    await page.evaluate(() => localStorage.clear());
    await page.goto('http://localhost:8080/login', { waitUntil: 'networkidle0' });
    await page.waitForSelector('input[type="email"]');
    await page.type('input[type="email"]', 'admin@healthtrack.com');
    await page.type('input[type="password"]', 'Admin@2026');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0' }),
      page.click('button[type="submit"]')
    ]);
    await new Promise(r => setTimeout(r, 2000));

    console.log('Capturing U - Users...');
    await page.goto('http://localhost:8080/admin/users', { waitUntil: 'networkidle0' });
    await new Promise(r => setTimeout(r, 1000));
    await page.screenshot({ path: path.join(outDir, 'U_Users_AdminUsers.png'), fullPage: true });

    console.log('Screenshots saved successfully!');
  } catch (error) {
    console.error('Error occurred:', error);
  } finally {
    await browser.close();
  }
})();
