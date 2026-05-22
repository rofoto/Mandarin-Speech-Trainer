const fs = require('fs');
const path = require('path');

function inlineCSSPlugin() {
  return {
    name: 'inline-css',
    setup(build) {
      build.onLoad({ filter: /\.css$/ }, async (args) => {
        const cssContent = fs.readFileSync(args.path, 'utf8');
        const code = [
          '(function() {',
          '  var style = document.createElement("style");',
          '  style.textContent = ' + JSON.stringify(cssContent) + ';',
          '  document.head.appendChild(style);',
          '})();',
        ].join('\n');
        return { contents: code, loader: 'js' };
      });
    },
  };
}

module.exports = inlineCSSPlugin;
