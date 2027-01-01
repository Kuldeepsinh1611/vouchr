const { join } = require("path");

/**
 * Ensures Puppeteer stores Chromium inside the project directory
 * so cloud hosts like Render can find the browser at runtime.
 * @type {import("puppeteer").Configuration}
 */
module.exports = {
    cacheDirectory: join(__dirname, ".cache", "puppeteer"),
};