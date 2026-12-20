"use client";

import { useMemo, useState } from "react";

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const costFields = [
  { key: "editing", label: "Editing and proofreading" },
  { key: "cover", label: "Cover design" },
  { key: "interior", label: "Interior design and formatting" },
  { key: "rights", label: "ISBN, permissions and other rights costs" },
  { key: "marketing", label: "Launch and marketing" },
  { key: "other", label: "Other one-time costs" },
] as const;

type CostKey = (typeof costFields)[number]["key"];

export function BookCostSimulator() {
  const [title, setTitle] = useState("");
  const [format, setFormat] = useState("Print book");
  const [fixed, setFixed] = useState<Record<CostKey, string>>({
    editing: "0",
    cover: "0",
    interior: "0",
    rights: "0",
    marketing: "0",
    other: "0",
  });
  const [unitCost, setUnitCost] = useState("0");
  const [sellingPrice, setSellingPrice] = useState("299");
  const [distributionFee, setDistributionFee] = useState("40");
  const [plannedSales, setPlannedSales] = useState("100");

  const values = useMemo(() => {
    const fixedCost = Object.values(fixed).reduce((sum, value) => sum + Math.max(0, Number(value) || 0), 0);
    const variableCost = Math.max(0, Number(unitCost) || 0);
    const price = Math.max(0, Number(sellingPrice) || 0);
    const fee = Math.min(100, Math.max(0, Number(distributionFee) || 0));
    const sales = Math.max(0, Math.floor(Number(plannedSales) || 0));
    const distributionAmount = price * fee / 100;
    const netPerSale = price - distributionAmount - variableCost;
    const breakEven = netPerSale > 0 ? Math.ceil(fixedCost / netPerSale) : null;
    const projectedContribution = netPerSale * sales;
    return {
      fixedCost,
      variableCost,
      price,
      fee,
      sales,
      distributionAmount,
      netPerSale,
      breakEven,
      projectedContribution,
      projectedResult: projectedContribution - fixedCost,
    };
  }, [fixed, unitCost, sellingPrice, distributionFee, plannedSales]);

  function exportReport() {
    const report = {
      tool: "ORVANIA Book Cost Simulator",
      generatedAt: new Date().toISOString(),
      title: title.trim(),
      format,
      currency: "INR",
      oneTimeCosts: Object.fromEntries(costFields.map((field) => [field.label, Number(fixed[field.key]) || 0])),
      variableCostPerSale: values.variableCost,
      plannedSellingPrice: values.price,
      assumedDistributionFeePercent: values.fee,
      plannedSales: values.sales,
      calculation: {
        totalOneTimeCosts: values.fixedCost,
        distributionFeePerSale: values.distributionAmount,
        estimatedNetPerSaleBeforeTax: values.netPerSale,
        breakEvenSales: values.breakEven,
        projectedContributionBeforeOneTimeCostsAndTax: values.projectedContribution,
        projectedResultBeforeTax: values.projectedResult,
      },
      assumptions: [
        "All amounts are user-entered planning assumptions, not live vendor or retailer quotations.",
        "Distribution fee is a simplified percentage of the selling price.",
        "Taxes, returns, discounts, payment charges, withholding, royalties and working-capital timing are excluded unless manually included in a cost field.",
        "The result is a scenario estimate, not a guarantee of sales or profit.",
      ],
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "orvania-book-cost-scenario.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function reset() {
    setTitle("");
    setFormat("Print book");
    setFixed({ editing: "0", cover: "0", interior: "0", rights: "0", marketing: "0", other: "0" });
    setUnitCost("0");
    setSellingPrice("299");
    setDistributionFee("40");
    setPlannedSales("100");
  }

  return (
    <main id="main-content" className="author-workspace cost-simulator-page">
      <section className="author-workspace-heading">
        <p className="eyebrow"><span /> ORVANIA AUTHOR TOOLS</p>
        <h1>Know your book’s <em>numbers.</em></h1>
        <p>Build a simple cost scenario, estimate the contribution per sale and see how many sales would recover your one-time costs.</p>
        <p className="local-storage-notice" role="note">This calculator runs in your browser. It does not fetch live printer, retailer or distributor rates, and your entries are not uploaded or saved to an ORVANIA account.</p>
      </section>

      <section className="cost-simulator-grid">
        <div className="cost-input-panel">
          <div className="cost-panel-heading"><p className="eyebrow">01 / YOUR EDITION</p><h2>Set up a scenario</h2></div>
          <label htmlFor="cost-title">Book title <span>(optional)</span></label>
          <input id="cost-title" value={title} maxLength={180} onChange={(event) => setTitle(event.target.value)} placeholder="Working title" />
          <label htmlFor="cost-format">Edition format</label>
          <select id="cost-format" value={format} onChange={(event) => setFormat(event.target.value)}>
            <option>Print book</option><option>eBook</option><option>Audiobook</option><option>Video book</option><option>Other</option>
          </select>

          <div className="cost-panel-heading cost-subheading"><p className="eyebrow">02 / ONE-TIME COSTS</p><h2>Preparation budget</h2></div>
          <p className="cost-help">Enter your own quotes or estimates in Indian rupees.</p>
          {costFields.map((field) => (
            <label className="cost-field" key={field.key} htmlFor={`cost-${field.key}`}>
              <span>{field.label}</span>
              <span className="cost-input-wrap"><span>₹</span><input id={`cost-${field.key}`} type="number" min="0" step="1" inputMode="decimal" value={fixed[field.key]} onChange={(event) => setFixed((current) => ({ ...current, [field.key]: event.target.value }))} /></span>
            </label>
          ))}

          <div className="cost-panel-heading cost-subheading"><p className="eyebrow">03 / PER-SALE ASSUMPTIONS</p><h2>Pricing and volume</h2></div>
          <label className="cost-field" htmlFor="cost-unit"><span>Production / delivery cost per sale</span><span className="cost-input-wrap"><span>₹</span><input id="cost-unit" type="number" min="0" step="1" inputMode="decimal" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} /></span></label>
          <label className="cost-field" htmlFor="cost-price"><span>Planned selling price</span><span className="cost-input-wrap"><span>₹</span><input id="cost-price" type="number" min="0" step="1" inputMode="decimal" value={sellingPrice} onChange={(event) => setSellingPrice(event.target.value)} /></span></label>
          <label className="cost-field" htmlFor="cost-fee"><span>Distribution fee assumption</span><span className="cost-input-wrap"><input id="cost-fee" type="number" min="0" max="100" step="0.1" inputMode="decimal" value={distributionFee} onChange={(event) => setDistributionFee(event.target.value)} /><span>%</span></span></label>
          <label className="cost-field" htmlFor="cost-sales"><span>Planned number of sales</span><span className="cost-input-wrap"><input id="cost-sales" type="number" min="0" step="1" inputMode="numeric" value={plannedSales} onChange={(event) => setPlannedSales(event.target.value)} /></span></label>
        </div>

        <aside className="cost-results-panel" aria-label="Calculated scenario results">
          <p className="eyebrow">YOUR SCENARIO / INR</p>
          <h2>What the numbers say.</h2>
          <p className="cost-scenario-title">{title.trim() || "Untitled book"} · {format}</p>
          <div className="cost-result-primary">
            <span>One-time preparation costs</span>
            <strong data-testid="fixed-cost">{money.format(values.fixedCost)}</strong>
          </div>
          <div className="cost-result-row"><span>Distribution fee per sale</span><strong>{money.format(values.distributionAmount)}</strong></div>
          <div className="cost-result-row"><span>Estimated net per sale*</span><strong data-testid="net-per-sale">{money.format(values.netPerSale)}</strong></div>
          <div className="cost-result-break-even">
            <span>Estimated break-even sales</span>
            <strong data-testid="break-even">{values.breakEven === null ? "Not reached" : values.breakEven.toLocaleString("en-IN")}</strong>
            <p>{values.breakEven === null ? "With these assumptions, each sale does not contribute enough to recover the one-time costs." : "Estimated sales needed to recover the one-time preparation costs."}</p>
          </div>
          <div className="cost-result-row"><span>Contribution at planned sales</span><strong>{money.format(values.projectedContribution)}</strong></div>
          <div className="cost-result-final">
            <span>Projected result before tax</span>
            <strong data-testid="projected-result">{money.format(values.projectedResult)}</strong>
            <p>{values.projectedResult >= 0 ? "This scenario covers the entered one-time costs." : "This scenario does not yet recover the entered one-time costs."}</p>
          </div>
          <button className="button button-dark cost-export-button" type="button" onClick={exportReport}>Export scenario (JSON)</button>
          <button className="cost-reset-button" type="button" onClick={reset}>Reset all values</button>
          <p className="cost-footnote">*Simplified estimate: selling price less the assumed distribution percentage and per-sale cost. Taxes, discounts, refunds, retailer-specific formulas, royalties and other charges are excluded unless entered in your costs. Confirm actual terms with each service provider before committing.</p>
        </aside>
      </section>
    </main>
  );
}
