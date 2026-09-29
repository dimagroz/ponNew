import "../features/link-list/link-list.js";

const demoList = document.getElementById("link-list");

const demoItems = Array.from(
  { length: 5 },
  (_, index) => `www.testlink.com/demo${index + 1}`
);

LinkListFeature.render(demoList, demoItems, {
  onRemoveClick: onDemoRemoveClick,
});

function onDemoRemoveClick(itemData) {}
