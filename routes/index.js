var express = require('express');
const puppeteer = require('puppeteer');

var router = express.Router();

router.get('/', async (req, res) => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();

  await page.setCookie(
    { name: 'i18n-prefs', value: 'USD', domain: '.amazon.com', path: '/' },
    { name: 'lc-main', value: 'en_US', domain: '.amazon.com', path: '/' },
    { name: 'zipCode', value: '10001', domain: '.amazon.com', path: '/' }
  );

  await page.goto(req.query.url);

  const products = await page.$$eval(
  'div.s-result-item[data-component-type="s-search-result"][data-asin]:not([data-asin=""])',
  items =>
    items.map(item => {
      const q = (sel) => item.querySelector(sel);

      return {
        asin: item.dataset.asin
      };
    })
);
  await browser.close();

  res.json({ products });
});


module.exports = router;