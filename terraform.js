"use strict";
/* Terraform content module: static panes; only the code blocks need wiring. */
document.querySelectorAll("pre").forEach(trackPre);
for (const pre of document.querySelectorAll(".walk-head + pre")) {
  pre.previousElementSibling.append(copyButton(pre.textContent, pre));
}
