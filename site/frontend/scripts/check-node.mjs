const min = [22, 6, 0];
const v = process.version.slice(1).split(".").map(Number);

function below() {
  for (let i = 0; i < min.length; i++) {
    const a = v[i] ?? 0;
    const b = min[i];
    if (a < b) return true;
    if (a > b) return false;
  }
  return false;
}

if (below()) {
  console.error(
    `\nSVA frontend requires Node.js >= ${min.join(".")}. Current: ${process.version}\n` +
      "Install from https://nodejs.org (LTS 22+) and restart the terminal.\n",
  );
  process.exit(1);
}
