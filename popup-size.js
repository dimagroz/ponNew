(function () {
  var size = localStorage.getItem("ponnew-popup-size");
  if (size !== "small" && size !== "medium" && size !== "large") {
    size = "medium";
  }
  document.documentElement.dataset.popupSize = size;
})();
