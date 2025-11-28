const express = require("express");
const puppeteer = require("puppeteer");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/scrape", async (req, res) => {
  const { state } = req.body;

  if (!state) return res.status(400).json({ error: "Missing state" });

  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"]
  });

  const page = await browser.newPage();
  await page.goto("https://nadres.res.in/NADRES_v2/home", {
    waitUntil: "networkidle0"
  });

  // Type state name
  await page.type("input[placeholder='Search by Location']", state);
  await page.click("button.btn.btn-primary");

  // Wait for table
  await page.waitForSelector("table tbody tr");

  // Scrape
  const data = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll("table tbody tr"));
    return rows.map((r) => {
      const cols = r.querySelectorAll("td");
      return {
        warning: cols[0]?.innerText.trim(),
        monthYear: cols[1]?.innerText.trim(),
        district: cols[2]?.innerText.trim(),
        disease: cols[3]?.innerText.trim(),
        uploaded: cols[4]?.innerText.trim(),
        updated: cols[5]?.innerText.trim()
      };
    });
  });

  await browser.close();
  res.json({ state, results: data });
});

app.listen(5000, () => console.log("NADRES scraper running on port 5000"));
