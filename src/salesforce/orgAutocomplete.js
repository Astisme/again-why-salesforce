"use strict";

/**
 * Derives unique saved organizations in their first-seen order.
 * @param {Array<{ org?: string; url?: string }>} tabs Saved tabs.
 * @param {{ extractOrgName: (value: string) => string }} TabRef Tab helper.
 * @param {string|null} [excludedOrg=null] Organization to exclude.
 * @return {string[]} Unique organization names.
 */
export function getSavedOrgSuggestions(tabs = [], TabRef, excludedOrg = null) {
	const seen = new Set();
	const suggestions = [];
	for (const tab of tabs) {
		const source = tab?.org || tab?.url;
		if (!source) continue;
		try {
			const org = TabRef.extractOrgName(source);
			if (!org || org === excludedOrg || seen.has(org)) continue;
			seen.add(org);
			suggestions.push(org);
		} catch {
			// Ignore malformed saved-tab URLs.
		}
	}
	return suggestions;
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
	const wrapperPosition =
		doc.defaultView?.getComputedStyle?.(wrapper)?.position;
	if (!wrapperPosition || wrapperPosition === "static") {
		wrapper.style.position = "relative";
	}

	const list = doc.createElement("div");
	list.className = "awsf-org-autocomplete";
	list.setAttribute("role", "listbox");
	list.style.cssText =
		"position:absolute;z-index:10000;left:0;top:100%;display:none;overflow-y:auto;max-height:7.4rem;min-width:max-content;max-width:75%;background:var(--lwc-colorBackgroundAlt,rgb(255,255,255));border:1px solid #c9c9c9;border-radius:.25rem;box-shadow:0 2px 4px rgba(0,0,0,.2);";
	wrapper.appendChild(list);

	let values = [];
	let activeIndex = -1;
	let open = false;

	const close = () => {
		open = false;
		activeIndex = -1;
		list.style.display = "none";
		list.replaceChildren();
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
			const option = doc.createElement("button");
			option.type = "button";
			option.textContent = value;
			option.title = value;
			option.setAttribute("role", "option");
			option.setAttribute("aria-selected", String(index === activeIndex));
			option.style.cssText =
				"display:block;width:100%;padding:.4rem .65rem;border:0;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:" +
				(index === activeIndex
					? "var(--lwc-colorBackgroundRowHover,#eef4ff)"
					: "transparent") +
				";cursor:pointer;";
			option.addEventListener("mouseenter", () => {
				activeIndex = index;
				render();
			});
			option.addEventListener("mousedown", (event) =>
				event.preventDefault(),
			);
			option.addEventListener("click", () => {
				input.value = value;
				input.dispatchEvent(new Event("input", { bubbles: true }));
				close();
				input.focus();
			});
			list.appendChild(option);
		}
		const modal =
			input.closest("section") || input.closest('[role="dialog"]');
		list.style.maxWidth = modal
			? `${modal.getBoundingClientRect().width * 0.75}px`
			: "75vw";
		list.style.display = "block";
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
		if (event.key === "Escape" && open) {
			event.preventDefault();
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
