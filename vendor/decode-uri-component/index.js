// expo-router reads URL parameters with query-string 7, which loads decode-uri-component
// with require() and expects a function. The version that fixes CVE-2026-118664 (0.5.1) only
// has a default export, so this hands that function over in the old shape.
// Delete this folder, its two package.json dependencies and the override once expo-router
// no longer depends on query-string 7.
module.exports = require('decode-uri-component-fixed').default;
