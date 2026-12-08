"use strict";

import { injectStyle } from "../core/functions.js";
import Tab from "../core/tab.js";

const AUTOCOMPLETE_STYLE_ID = "awsf-org-autocomplete-style";

/**
 * Derives unique saved organizations in their first-seen order.
 * @param {Array<{ org?: string; url?: string }>} tabs Saved tabs.
 * @param {string|null} [excludedOrg=null] Organization to exclude.
 * @return {string[]} Unique organization names.
 */
export function getSavedOrgSuggestions(tabs = [], excludedOrg = null) {
	const suggestions = new Set();
	for (const tab of tabs) {
		const source = tab?.org ?? tab?.url;
		if (source == null || source === "") continue;
		const org = Tab.extractOrgName(source);
		if (org && org !== excludedOrg) suggestions.add(org);
	}
	return [...suggestions];
}

/**
 * Creates one autocomplete option.
 *
 * @param {Document} doc Owner document.
 * @param {string} value Organization name.
 * @param {number} index Option index.
 * @param {number} activeIndex Currently active option.
 * @param {(index: number) => void} onHover Hover callback.
 * @param {(value: string) => void} onSelect Selection callback.
 * @return {HTMLButtonElement} Option element.
 */
function createAutocompleteOption(
	doc,
	value,
	index,
	activeIndex,
	onHover,
	onSelect,
) {
	const option = doc.createElement("button");
	option.type = "button";
	option.className = "awsf-org-autocomplete__option";
	option.textContent = value;
	option.title = value;
	option.setAttribute("role", "option");
	option.setAttribute("aria-selected", String(index === activeIndex));
	option.classList.toggle(
		"awsf-org-autocomplete__option--active",
		index === activeIndex,
	);
	option.addEventListener("mouseenter", () => onHover(index));
	option.addEventListener("mousedown", (event) => event.preventDefault());
	option.addEventListener("click", () => onSelect(value));
	return option;
}

/**
 * Attaches an accessible autocomplete dropdown to an input.
 * The source is re-read on focus, intentionally not while the dropdown is open.
 * @param {HTMLElement} input Input or textarea.
 * @param {() => string[]} getSuggestions Suggestion source.
 * @return {void}
 */
export function attachOrgAutocomplete(input, getSuggestions) {
	if (!input?.addEventListener || typeof getSuggestions !== "function")
		return;
	const doc = input.ownerDocument;
	const wrapper = input.parentElement;
	if (!doc || !wrapper) return;

	injectStyle(AUTOCOMPLETE_STYLE_ID, {
		link: chrome.runtime.getURL("salesforce/css/orgAutocomplete.css"),
	});

	const wrapperPosition =
		doc.defaultView?.getComputedStyle?.(wrapper)?.position;
	if (!wrapperPosition || wrapperPosition === "static") {
		wrapper.style.position = "relative";
	}

	const list = doc.createElement("div");
	list.className = "awsf-org-autocomplete";
	list.setAttribute("role", "listbox");
	list.hidden = true;
	wrapper.appendChild(list);

	let values = [];
	let activeIndex = -1;
	let open = false;

	const close = () => {
		open = false;
		activeIndex = -1;
		list.hidden = true;
		list.replaceChildren();
	};
	const select = (value) => {
		input.value = value;
		input.dispatchEvent(new Event("input", { bubbles: true }));
		close();
		input.focus();
	};
	const render = () => {
		const query = input.value.toLocaleLowerCase();
		const matches = values.filter((value) =>
			value.toLocaleLowerCase().includes(query),
		);
		list.replaceChildren();
		if (!matches.length) {
			close();
			return;
		}
		for (const [index, value] of matches.entries()) {
			list.appendChild(
				createAutocompleteOption(
					doc,
					value,
					index,
					activeIndex,
					(nextIndex) => {
						activeIndex = nextIndex;
						render();
					},
					select,
				),
			);
		}
		const modal =
			input.closest("section") || input.closest('[role="dialog"]');
		list.style.maxWidth = modal
			? `${modal.getBoundingClientRect().width * 0.75}px`
			: "75vw";
		list.hidden = false;
		open = true;
	};
	const refresh = () => {
		values = getSuggestions();
		activeIndex = -1;
		render();
	};

	input.addEventListener("focus", refresh);
	input.addEventListener("input", () => {
		if (open) {
			activeIndex = -1;
			render();
		}
	});
	input.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			if (open) event.preventDefault();
			close();
			return;
		}
		if (!open || !["ArrowDown", "ArrowUp", "Enter"].includes(event.key))
			return;
		const options = Array.from(list.querySelectorAll('[role="option"]'));
		if (event.key === "Enter") {
			if (activeIndex >= 0) {
				event.preventDefault();
				options[activeIndex]?.click();
			}
			return;
		}
		event.preventDefault();
		activeIndex =
			(activeIndex +
				(event.key === "ArrowDown" ? 1 : -1) +
				options.length) %
			options.length;
		render();
		list.children[activeIndex]?.scrollIntoView?.({ block: "nearest" });
	});
	doc.addEventListener("mousedown", (event) => {
		if (event.target !== input && !list.contains(event.target)) close();
	});
}
