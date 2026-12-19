"use strict";

// One price list for both pages. Keep the keys stable for printed QR links.
// Prices are in cents. A null price means the client hasn't provided it yet.
const spice = (name, cents, alias = "") => ({
  name, alias, group: "spices", options: [[cents, cents == null ? "" : "4 oz bottle"]]
});
const catalog = {
  "brazilian-steak-seasoning": spice("Brazilian Steak Seasoning", 500),
  "cajun-seasoning": spice("Cajun Seasoning", 500),
  "chai-masala": {name: "Chai Masala", alias: "Chai Tea Masala", group: "spices",
    options: [[700, "4 oz bottle"], [1200, "8 oz bottle"]]},
  "creole-seasoning": spice("Creole Seasoning", 500),
  "curry-seasoning": spice("Curry Seasoning", 600),
  "dhana-jeero-mix": spice("Dhana Jeero Mix", 400, "Cumin/Coriander Mix"),
  "fish-masala": spice("Fish Masala", 600, "Fish Seasoning"),
  "garam-masala": spice("Garam Masala", 400),
  "karahi-gosht-masala": spice("Karahi Gosht Masala", null),
  "kitchen-king-masala": spice("Kitchen King Masala", 500),
  "lemon-pepper-seasoning": spice("Lemon Pepper Seasoning", 400),
  "moroccan-spice-blend": spice("Moroccan Spice Seasoning", 600, "Moroccan Spice Blend"),
  "shish-kabab-seasoning": spice("Shish Kabab Seasoning", 600),
  "smoky-mango-rub": spice("Smoky Mango Rub", 600),
  "tandoori-masala": spice("Tandoori Masala", 500),
  "tex-mex-seasoning": spice("Tex-Mex Seasoning", 500),
  "tikka-masala": spice("Tikka Masala", 500),
  "turmeric-powder": spice("Turmeric Powder", 400),
  "chevdo": {name: "Chevdo (spiced lentil mix)", alias: "Spiced Lentil Snack Mix (Chevdo)", group: "snacks", options: [[800, "500 g container"]]},
  "lemon-chili-peanuts": {name: "Lemon-Chili Peanuts", group: "snacks", options: [[null, ""]]},
  "thepla": {name: "Thepla", group: "snacks", options: [[75, "per piece"]]},
  "pera": {name: "Pera/Penda/Peda", alias: "Pera", group: "sweets", options: [[100, "per piece"]], deal: {count: 6, cents: 500}}
};

const money = cents => cents == null ? "N/A" : "$" + (cents / 100).toFixed(2);
const dealText = p => p.deal ? p.deal.count + " for " + money(p.deal.cents) : "";
// The alternate names from the price sheet are search terms only.

function setupProducts() {
  const groups = [...document.querySelectorAll(".group")];
  const items = [...document.querySelectorAll(".item")];
  const buttons = document.querySelectorAll("[data-group]");
  const search = document.getElementById("search");
  const hint = document.querySelector(".hint");
  const normalHint = hint.textContent;
  let active = "all";
  for (const item of items) {
    const p = catalog[item.id];
    const prices = p.options.map(([cents, size]) =>
      '<span>' + money(cents) + ' <small>' + (size || "Ask for price") + '</small></span>');
    if (p.deal) prices.push("<span>" + dealText(p) + "</span>");
    item.querySelector("summary").innerHTML = '<span>' + p.name +
      '</span><span class="prices">' + prices.join("") + '</span>';
    item.addEventListener("toggle", () => {
      if (item.open) {
        history.replaceState(null, "", "#" + item.id);
      } else if (location.hash === "#" + item.id) {
        history.replaceState(null, "", "#" + active);
      }
    });
  }

  const normalize = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
  function filter() {
    const query = normalize(search.value);
    let count = 0;
    buttons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.group === active)));
    for (const item of items) {
      const p = catalog[item.id];
      item.hidden = (active !== "all" && active !== p.group) ||
        !normalize(p.name + " " + (p.alias || "")).includes(query);
      if (item.hidden) item.open = false;
      else count++;
    }
    for (const group of groups) group.hidden = !group.querySelector(".item:not([hidden])");
    hint.textContent = count ? normalHint : "No matches. Try another name or select All.";
  }
  function readLink() {
    const id = location.hash.slice(1);
    const target = items.find(item => item.id === id);
    active = groups.some(g => g.id === id) ? id : "all";
    search.value = "";
    items.forEach(item => item.open = item === target);
    filter();
    if (target) requestAnimationFrame(() => target.scrollIntoView({block: "start"}));
  }
  buttons.forEach(button => button.addEventListener("click", () => {
    active = button.dataset.group;
    search.value = "";
    items.forEach(item => item.open = false);
    history.replaceState(null, "", "#" + active);
    filter();
  }));
  search.addEventListener("input", filter);
  window.addEventListener("hashchange", readLink);
  readLink();
}

function setupOrder() {
  const form = document.querySelector("form");
  const ready = !form.action.includes("YOUR_FORM_ID");
  document.getElementById("setup").hidden = ready;
  const prices = document.querySelector(".price-scroll");
  const choices = [];
  for (const [group, heading] of Object.entries({spices:"Spice Blends", snacks:"Indian Snacks", sweets:"Indian Sweets"})) {
    const table = document.createElement("table");
    table.innerHTML = '<caption>' + heading + '</caption><thead><tr><th scope="col">Product</th>' +
      '<th scope="col">Price</th><th scope="col">Qty</th></tr></thead><tbody></tbody>';
    prices.append(table);
    for (const p of Object.values(catalog)) {
      if (p.group !== group) continue;
      for (const [cents, size] of p.options) {
        const name = p.name + (size ? ", " + size : "");
        const row = table.tBodies[0].insertRow();
        row.innerHTML = '<td><label><input type="checkbox" class="pick"><span>' + p.name +
          '</span></label></td><td>' + money(cents) + '<small>' + (size || "Ask for price") +
          '</small><small>' + dealText(p) + '</small></td><td><input type="number" aria-label="Quantity for ' +
          name + '" min="1" step="1" value="1" required disabled></td>';
        const [pick, qty] = row.querySelectorAll("input");
        pick.setAttribute("aria-label", "Select " + name);
        choices.push({pick, qty, p, name, cents});
        row.addEventListener("click", e => {
          if (!e.target.closest("label,input")) pick.click();
        });
        pick.addEventListener("change", update);
        qty.addEventListener("input", update);
      }
    }
  }

  function update() {
    let total = 0, hasMissing = false, valid = true;
    const lines = [];
    const list = document.getElementById("selected-list");
    list.replaceChildren();
    for (const {pick, qty, p, name, cents} of choices) {
      qty.disabled = !pick.checked;
      if (!pick.checked) continue;
      const n = qty.valueAsNumber;
      let amount = null;
      if (!qty.validity.valid || !Number.isSafeInteger(n)) valid = false;
      else if (cents == null) hasMissing = true;
      else {
        const d = p.deal;
        amount = d ? Math.floor(n / d.count) * d.cents + (n % d.count) * cents : n * cents;
        total += amount;
      }
      const line = qty.validity.valid && Number.isSafeInteger(n)
        ? n + " × " + name + " · " + money(amount) : name + " · Enter a positive whole quantity";
      lines.push(line);
      const li = document.createElement("li");
      li.textContent = line;
      list.append(li);
    }
    document.getElementById("selected-empty").hidden = lines.length > 0;
    document.getElementById("na-note").hidden = !hasMissing;
    document.getElementById("total").textContent = valid ? (total / 100).toFixed(2) : "…";
    form.querySelector("button").disabled = !ready || !lines.length || !valid;
    document.getElementById("selected-items").value = lines.length && valid
      ? [...lines, (hasMissing ? "Known prices only: " : "Total: ") + money(total)].join("\n") : "";
  }
  form.addEventListener("submit", e => {
    update();
    if (form.querySelector("button").disabled) e.preventDefault();
  });
  window.addEventListener("pageshow", update);
  update();
}

if (document.querySelector(".catalog")) setupProducts();
if (document.querySelector(".order-layout")) setupOrder();
