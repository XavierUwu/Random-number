// Animate the hero number randomly
const el = document.getElementById('num');
const nums = [7, 42, 13, 88, 3, 57, 99, 21, 64, 36];
let i = 0;
setInterval(() => {
    i = (i + 1) % nums.length;
    el.textContent = nums[i];
}, 1800);
