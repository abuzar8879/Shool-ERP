const BELOW_TWENTY = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigits(value) {
  if (value < 20) return BELOW_TWENTY[value];
  return `${TENS[Math.floor(value / 10)]} ${BELOW_TWENTY[value % 10]}`.trim();
}

function threeDigits(value) {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  return `${hundreds ? `${BELOW_TWENTY[hundreds]} Hundred` : ""} ${rest ? twoDigits(rest) : ""}`.trim();
}

function indianNumber(value) {
  if (!value) return "Zero";
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const rest = value % 1000;
  return [
    crore ? `${threeDigits(crore)} Crore` : "",
    lakh ? `${threeDigits(lakh)} Lakh` : "",
    thousand ? `${threeDigits(thousand)} Thousand` : "",
    rest ? threeDigits(rest) : "",
  ].filter(Boolean).join(" ");
}

export function amountInWords(value) {
  const cents = Math.round(Number(value || 0) * 100);
  const rupees = Math.floor(Math.abs(cents) / 100);
  const paise = Math.abs(cents) % 100;
  const words = `Rupees ${indianNumber(rupees)}`;
  return paise ? `${words} and ${indianNumber(paise)} Paise Only` : `${words} Only`;
}
