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

  await page.goto(req.query.url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('div.s-result-item', { timeout: 10000 });

  const products = await page.$$eval(
    'div.s-result-item[data-component-type="s-search-result"][data-asin]:not([data-asin=""])',
    items =>
      items.map(item => {
        const q = (sel) => item.querySelector(sel);

        // ⭐ Rating
        const ratingEl = q('div[data-cy="reviews-block"] span.a-size-small.a-color-base');

        // 🔢 Review count
        const reviewEl = q('div[data-cy="reviews-block"] span.a-size-mini');

        // 🛒 Bought
        const boughtEl = q('div[data-cy="reviews-block"] span.a-size-base.a-color-secondary');

        // 💰 Prices
        const prices = item.querySelectorAll('span.a-offscreen');
        const price = prices[0]?.textContent.replace(/[^0-9.]/g, '') || null;
        const listPrice = prices[1]?.textContent.replace(/[^0-9.]/g, '') || null;

        // 🔥 Review fallback
        const reviewLink = q('a[aria-label*="ratings"]');
        const reviewCountFallback = reviewLink
          ? reviewLink.getAttribute('aria-label').match(/\d+/)?.[0]
          : null;
    
        return {
          asin: item.dataset.asin,
          rating: ratingEl ? ratingEl.textContent.trim() : null,
          reviewCount: reviewEl
            ? reviewEl.textContent.replace(/[()]/g, '').trim()
            : reviewCountFallback,
          bought: boughtEl
            ? boughtEl.textContent.match(/[\d,.K+]+/)?.[0] || null
            : null,
          price,
          listPrice
        };
      })
  );

  await browser.close();

  res.json({ products });
});

module.exports = router;