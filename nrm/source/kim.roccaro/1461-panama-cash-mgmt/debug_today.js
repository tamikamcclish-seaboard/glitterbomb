// Reproduce the exact same logic as the gantt-chart.html
const projectStart = new Date(2025, 9, 13);  // Oct 13, 2025
const dayMs = 86400000;
const dayWidth = 5;

const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

const daysDiff = Math.round((today - projectStart) / dayMs);
const todayX = daysDiff * dayWidth;

console.log("System date:", now.toISOString());
console.log("today (midnight local):", today.toString());
console.log("projectStart:", projectStart.toString());
console.log("Diff ms:", today - projectStart);
console.log("Days from project start:", daysDiff);
console.log("todayX pixel:", todayX);

// Also check what a known April 3 date would produce
const apr3 = new Date(2026, 3, 3);
const apr3Days = Math.round((apr3 - projectStart) / dayMs);
console.log("\nExpected Apr 3 days:", apr3Days, "pixel:", apr3Days * dayWidth);

// Check what date lands at the position the user sees (between Jun 1 and Jun 8)
const jun1 = new Date(2026, 5, 1);
const jun8 = new Date(2026, 5, 8);
console.log("Jun 1 days:", Math.round((jun1 - projectStart) / dayMs), "pixel:", Math.round((jun1 - projectStart) / dayMs) * dayWidth);
console.log("Jun 8 days:", Math.round((jun8 - projectStart) / dayMs), "pixel:", Math.round((jun8 - projectStart) / dayMs) * dayWidth);
