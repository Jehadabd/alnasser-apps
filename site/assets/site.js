// تحسينات صغيرة فقط؛ الموقع يُقرأ ويُنزَّل منه كاملاً بدون هذا الملف.
// لا طلبات شبكة، لا تخزين، لا تتبّع.
(function () {
  "use strict";

  // 1) زر «نسخ البصمة»
  if (navigator.clipboard && window.isSecureContext) {
    document.querySelectorAll("button.copy[data-copy]").forEach(function (btn) {
      var target = document.getElementById(btn.getAttribute("data-copy"));
      if (!target) return;
      btn.hidden = false;
      btn.addEventListener("click", function () {
        navigator.clipboard.writeText(target.textContent.trim()).then(function () {
          btn.textContent = "نُسخت البصمة";
          setTimeout(function () { btn.textContent = "نسخ البصمة"; }, 2500);
        });
      });
    });
  }

  // 2) جهازك أولاً: زر منصتك يتقدّم، وخطواتها وحدها تبقى مفتوحة
  var ua = navigator.userAgent || "";
  var mine = /Android/i.test(ua) ? "android" : (/Windows/i.test(ua) ? "windows" : null);
  if (mine) {
    document.querySelectorAll(".btns, .pair").forEach(function (box) {
      var el = box.querySelector('[data-platform="' + mine + '"]');
      if (el && box.firstElementChild !== el) box.insertBefore(el, box.firstElementChild);
    });
  }

  // 3) الفاتورة التجريبية في الواجهة
  var demo = document.querySelector("[data-demo]");
  if (!demo) return;
  var receipt = demo.querySelector(".receipt");
  var list = demo.querySelector(".receipt-lines");
  var totalEl = demo.querySelector(".receipt-total b");
  var save = demo.querySelector(".save");
  var pays = demo.querySelectorAll("[data-pay]");
  var fmt = function (n) { return n.toLocaleString("en-US"); };
  var pay = "cash", saved = false;

  var items = Array.prototype.map.call(demo.querySelectorAll(".try-items button"), function (b) {
    return { el: b, name: b.dataset.name, price: +b.dataset.price, cost: +b.dataset.cost, stock: +b.dataset.stock, qty: 0 };
  });
  var books = {};
  document.querySelectorAll("[data-book]").forEach(function (d) {
    books[d.dataset.book] = { el: d, value: +d.dataset.value };
  });
  if (items[0]) items[0].qty = 1;
  if (items[1]) items[1].qty = 4;

  function draw(added) {
    var total = 0, any = false;
    list.textContent = "";
    items.forEach(function (i) {
      if (i.qty) {
        any = true; total += i.price * i.qty;
        var li = document.createElement("li");
        [["span", i.name], ["span", "×" + i.qty], ["b", fmt(i.price * i.qty)]].forEach(function (p, n) {
          var c = document.createElement(p[0]);
          c.textContent = p[1];
          if (n === 1) { c.className = "qty"; c.dir = "ltr"; }
          li.appendChild(c);
        });
        if (i === added) li.className = "new";
        list.appendChild(li);
      }
      i.el.querySelector(".stock b").textContent = i.stock;
      i.el.disabled = i.qty >= i.stock && !saved;
    });
    if (!any) {
      var h = document.createElement("li");
      h.className = "hint";
      h.textContent = "الفاتورة فارغة. اضغط مادة من القائمة.";
      list.appendChild(h);
    }
    totalEl.textContent = fmt(total);
    save.disabled = !any || saved;
    receipt.classList.toggle("on-debt", pay === "debt");
    pays.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.pay === pay)); b.disabled = saved; });
  }

  function fresh() {   // فاتورة جديدة بعد الحفظ
    if (!saved) return;
    saved = false;
    receipt.classList.remove("saved");
    save.textContent = "احفظ الفاتورة";
    items.forEach(function (i) { i.qty = 0; });
    Object.keys(books).forEach(function (k) { books[k].el.classList.remove("bump"); });
  }

  function post(key, add) {
    var b = books[key];
    if (!b || !add) return;
    var from = b.value, start = performance.now(), num = b.el.querySelector("b");
    b.value += add;
    b.el.classList.add("bump");
    b.el.querySelector("i").textContent = "+" + fmt(add);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { num.textContent = fmt(b.value); return; }
    var to = b.value;
    setTimeout(function () { num.textContent = fmt(b.value); }, 700);  // ضمان الرقم النهائي ولو كانت الصفحة في الخلفية
    requestAnimationFrame(function step(now) {
      var t = Math.min(1, (now - start) / 600);
      num.textContent = fmt(Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(step);
    });
  }

  items.forEach(function (i) {
    i.el.addEventListener("click", function () {
      fresh();
      if (i.qty < i.stock) i.qty++;
      draw(i);
    });
  });
  pays.forEach(function (b) {
    b.addEventListener("click", function () { pay = b.dataset.pay; draw(); });
  });
  save.addEventListener("click", function () {
    var total = 0, cost = 0;
    items.forEach(function (i) { total += i.price * i.qty; cost += i.cost * i.qty; i.stock -= i.qty; });
    saved = true;
    receipt.classList.add("saved");
    draw();
    save.textContent = "اضغط مادة لفاتورة جديدة";
    post(pay === "cash" ? "cash" : "debt", total);
    post("profit", total - cost);
  });
  draw();
})();
