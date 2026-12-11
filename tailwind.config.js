/** @type {import('tailwindcss').Config} */
module.exports = {
  // Generated homepage/archive markup is emitted by scripts after source
  // HTML is read. Scan those generators so their utility classes exist in
  // the production stylesheet, not just in the JavaScript template strings.
  content: ["./*.html", "./posts/**/*.html", "./scripts/**/*.js"],
  theme: {
    extend: {},
  },
  plugins: [],
}
