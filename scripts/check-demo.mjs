// Run the built pages against the local streams. A development server can mask a lost registration.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { preview } from 'vite';

const server = await preview({ root: 'demo', preview: { host: '127.0.0.1', port: 0 } });
try {
  const browser = await chromium.launch();
  try {
    for (const family of ['html', 'react']) {
      const page = await browser.newPage({ permissions: ['clipboard-read', 'clipboard-write'] });
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.setDefaultTimeout(15000);
      await page.goto(
        new URL(family === 'html' ? 'index.html' : 'react.html', server.resolvedUrls.local[0]).href,
      );
      await page.locator('#status.ok').waitFor();
      // The skin drives the media only inside a registered player. A build that loses the player leaves the controls without effect.
      await page.locator('#watch').getByRole('button', { name: 'Play' }).first().click();
      await page.waitForFunction(() => {
        const media = document.querySelector('mattebox-video') ?? document.querySelector('video');
        return media !== null && !media.paused && media.currentTime > 0;
      });
      assert.equal(await page.locator('#preset').inputValue(), 'full');
      await page.setViewportSize({ width: 375, height: 812 });
      await page.getByRole('button', { name: 'Copy install command' }).click();
      await page.locator('#copy-install.copied').waitFor();
      assert.equal(
        await page.evaluate(() => navigator.clipboard.readText()),
        await page.locator('#install').textContent(),
      );
      assert.ok(
        await page
          .locator('.install-line')
          .evaluate((line) => line.scrollWidth <= line.clientWidth),
      );
      await page.setViewportSize({ width: 1280, height: 800 });
      const tabs = page.locator('#code [role=tab]');
      assert.equal(await tabs.count(), 1);
      const code = page.locator('#code-view');
      assert.match(await code.textContent(), new RegExp(`@mattebox/videojs/${family}/full`));
      await page.locator('#open-content').click();
      await page.getByText('HLS, live, a sliding window of 12 seconds', { exact: true }).click();
      await page.locator('#example option[value=dvr]:enabled').waitFor({ state: 'attached' });
      await page.selectOption('#example', 'dvr');
      await page.locator('#dvr input').waitFor();
      assert.equal(await tabs.count(), family === 'html' ? 2 : 3);
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Download .zip' }).click();
      const zip = await download;
      assert.equal(await zip.failure(), null);
      assert.equal(zip.suggestedFilename(), `player-${family}.zip`);
      await page.selectOption('#example', 'auto');
      assert.equal(await page.locator('#dvr input').count(), 0);
      assert.equal(await tabs.count(), 2);
      await page.selectOption('#example', 'basic');
      assert.match(await code.textContent(), /live-video/);
      assert.equal(await tabs.count(), 1);
      assert.deepEqual(errors, []);
      console.log(
        `${family} passed basic playback, live playback, DVR download and automatic skins`,
      );
      await page.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
