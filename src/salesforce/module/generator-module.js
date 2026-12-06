"use strict";
import {
	BROWSER as _BROWSER,
	CXM_PIN_TAB as _CXM_PIN_TAB,
	CXM_REMOVE_TAB as _CXM_REMOVE_TAB,
	CXM_UNPIN_TAB as _CXM_UNPIN_TAB,
	EXTENSION_GITHUB_LINK as _EXTENSION_GITHUB_LINK,
	EXTENSION_LABEL as _EXTENSION_LABEL,
	EXTENSION_NAME as _EXTENSION_NAME,
	GENERIC_PINNED_TAB_STYLE_KEY as _GENERIC_PINNED_TAB_STYLE_KEY,
	GENERIC_TAB_STYLE_KEY as _GENERIC_TAB_STYLE_KEY,
	HIDDEN_CLASS as _HIDDEN_CLASS,
	HTTPS as _HTTPS,
	LIGHTNING_FORCE_COM as _LIGHTNING_FORCE_COM,
	LINK_NEW_BROWSER as _LINK_NEW_BROWSER,
	MODAL_ID,
	ORG_PINNED_TAB_STYLE_KEY as _ORG_PINNED_TAB_STYLE_KEY,
	ORG_TAB_CLASS as _ORG_TAB_CLASS,
	ORG_TAB_STYLE_KEY as _ORG_TAB_STYLE_KEY,
	PIN_TAB_CLASS as _PIN_TAB_CLASS,
	SETUP_LIGHTNING as _SETUP_LIGHTNING,
	TAB_STYLE_BACKGROUND as _TAB_STYLE_BACKGROUND,
	TAB_STYLE_BOLD as _TAB_STYLE_BOLD,
	TAB_STYLE_BORDER as _TAB_STYLE_BORDER,
	TAB_STYLE_COLOR as _TAB_STYLE_COLOR,
	TAB_STYLE_HOVER as _TAB_STYLE_HOVER,
	TAB_STYLE_ITALIC as _TAB_STYLE_ITALIC,
	TAB_STYLE_SHADOW as _TAB_STYLE_SHADOW,
	TAB_STYLE_TOP as _TAB_STYLE_TOP,
	TAB_STYLE_UNDERLINE as _TAB_STYLE_UNDERLINE,
	TOAST_ERROR as _TOAST_ERROR,
	TOAST_SUCCESS as _TOAST_SUCCESS,
	USE_LIGHTNING_NAVIGATION as _USE_LIGHTNING_NAVIGATION,
} from "../../core/constants.js";
import {
	applyGlobalOverride as _applyGlobalOverride,
	getCssRule as _getCssRule,
	getCssSelector as _getCssSelector,
	getPinnedSpecificKey as _getPinnedSpecificKey,
	getSettings as _getSettings,
	getStyleSettings as _getStyleSettings,
	injectStyle as _injectStyle,
	performLightningRedirect as _performLightningRedirect,
} from "../../core/functions.js";
import _Tab from "../../core/tab.js";
import {
	ensureAllTabsAvailability as _ensureAllTabsAvailability,
	TabContainer as _TabContainer,
} from "../../core/tabContainer.js";
import { TranslationService as _TranslationService } from "../../core/translator.js";

import { getCurrentHref as _getCurrentHref } from "../sf-elements.js";
import { updateModalBodyOverflow as _updateModalBodyOverflow } from "../modal-layout.js";

let BROWSER = _BROWSER;
let CXM_PIN_TAB = _CXM_PIN_TAB;
let CXM_REMOVE_TAB = _CXM_REMOVE_TAB;
let CXM_UNPIN_TAB = _CXM_UNPIN_TAB;
/** @type {string} */
let EXTENSION_GITHUB_LINK = _EXTENSION_GITHUB_LINK;
let EXTENSION_LABEL = _EXTENSION_LABEL;
let EXTENSION_NAME = _EXTENSION_NAME;
let GENERIC_PINNED_TAB_STYLE_KEY = _GENERIC_PINNED_TAB_STYLE_KEY;
let GENERIC_TAB_STYLE_KEY = _GENERIC_TAB_STYLE_KEY;
let HIDDEN_CLASS = _HIDDEN_CLASS;
let HTTPS = _HTTPS;
let LIGHTNING_FORCE_COM = _LIGHTNING_FORCE_COM;
let LINK_NEW_BROWSER = _LINK_NEW_BROWSER;
let ORG_PINNED_TAB_STYLE_KEY = _ORG_PINNED_TAB_STYLE_KEY;
let ORG_TAB_CLASS = _ORG_TAB_CLASS;
let ORG_TAB_STYLE_KEY = _ORG_TAB_STYLE_KEY;
let PIN_TAB_CLASS = _PIN_TAB_CLASS;
let SETUP_LIGHTNING = _SETUP_LIGHTNING;
let TAB_STYLE_BACKGROUND = _TAB_STYLE_BACKGROUND;
let TAB_STYLE_BOLD = _TAB_STYLE_BOLD;
let TAB_STYLE_BORDER = _TAB_STYLE_BORDER;
let TAB_STYLE_COLOR = _TAB_STYLE_COLOR;
let TAB_STYLE_HOVER = _TAB_STYLE_HOVER;
let TAB_STYLE_ITALIC = _TAB_STYLE_ITALIC;
let TAB_STYLE_SHADOW = _TAB_STYLE_SHADOW;
let TAB_STYLE_TOP = _TAB_STYLE_TOP;
let TAB_STYLE_UNDERLINE = _TAB_STYLE_UNDERLINE;
let TOAST_ERROR = _TOAST_ERROR;
let TOAST_SUCCESS = _TOAST_SUCCESS;
let USE_LIGHTNING_NAVIGATION = _USE_LIGHTNING_NAVIGATION;
const applyGlobalOverride = _applyGlobalOverride;
let getCssRule = _getCssRule;
let getCssSelector = _getCssSelector;
let getPinnedSpecificKey = _getPinnedSpecificKey;
let getSettings = _getSettings;
let getStyleSettings = _getStyleSettings;
let injectStyle = _injectStyle;
let performLightningRedirect = _performLightningRedirect;
let Tab = _Tab;
let ensureAllTabsAvailability = _ensureAllTabsAvailability;
let TabContainer = _TabContainer;
let getTranslations = _TranslationService.getTranslations;
let getCurrentHref = _getCurrentHref;
let updateModalBodyOverflow = _updateModalBodyOverflow;

let TOAST_ID = "";
let MODAL_CONFIRM_ID = "";

/**
 * Recomputes derived modal identifiers from the current extension name.
 *
 * @return {void}
 */
function updateGeneratorIds() {
	TOAST_ID = `${EXTENSION_NAME}-toast`;
	MODAL_CONFIRM_ID = `${EXTENSION_NAME}-modal-confirm`;
}

updateGeneratorIds();

/**
 * Lazily resolves the toast runtime helper to avoid circular module loading.
 *
 * @param {string} message Message key.
 * @param {string} [status=undefined] Optional toast status.
 * @return {Promise<void>}
 */
async function defaultShowToast(message, status = undefined) {
	const toastModule = await import("../toast.js");
	await toastModule.showToast(message, status);
	showToast = toastModule.showToast;
}

let showToast = defaultShowToast;

/**
 * Assigns an override value only when it is not nullish.
 *
 * @template T
 * @param {T | null | undefined} nextValue Candidate override value.
 * @param {(value: T) => void} assign Setter for the target runtime dependency.
 * @return {void}
 */
function applyOverride(nextValue, assign) {
	if (nextValue != null) {
		assign(nextValue);
	}
}

/**
 * Generates a random number with the specified number of digits.
 * - Calculates the lower bound as 10^(digits - 1) (e.g., 10 for 2 digits, 100 for 3 digits).
 * - Multiplies a random value (0 to 1) by the range (9 * 10^(digits - 1)) and adds the lower bound.
 * - Ensures the result is a whole number with the correct number of digits.
 *
 * @param {number} digits - The number of digits for the random number. Must be greater than 1.
 * @return {number} A random number with the specified number of digits
 * @throws Error when digits <= 1
 */
function getRng_n_digits(digits = 1) {
	if (digits <= 1) {
		throw new Error("error_required_params");
	}
	const tenToTheDigits = Math.pow(10, digits - 1);
	return Math.floor(Math.random() * 9 * tenToTheDigits) + tenToTheDigits;
}

/**
 * Determines the target for a link based on the click event and URL.
 *
 * @param {Event} e - The click event triggered by the link.
 * @param {string} url - The URL of the link being clicked.
 * @return {string} The target for the link, either "_blank" or "_top".
 */
function _getLinkTarget(e, url) {
	return e.ctrlKey || e.metaKey || !url.includes(SETUP_LIGHTNING)
		? "_blank"
		: "_top";
}

/**
 * Handles the click event for a Lightning Link and determines the appropriate target for navigation.
 *
 * @param {Event} e - the click event
 */
export async function handleLightningLinkClick(e) {
	e.preventDefault();
	const currentTarget = e.currentTarget ?? e.target;
	const metaCtrl = { ctrlKey: e.ctrlKey, metaKey: e.metaKey };
	const url = currentTarget?.href;
	if (url == null) {
		await showToast("error_redirect", TOAST_ERROR);
		return;
	}
	const [allTabs, settings] = await Promise.all([
		ensureAllTabsAvailability(),
		getSettings([LINK_NEW_BROWSER, USE_LIGHTNING_NAVIGATION]),
	]);
	void allTabs.handleClickTabByData({ url: Tab.minifyURL(url) });
	const linkTarget = currentTarget.target ?? "";
	const fallbackTarget =
		linkTarget === "" ? _getLinkTarget(metaCtrl, url) : linkTarget;
	const target = settings?.some(
		(setting) => setting.id === LINK_NEW_BROWSER && setting.enabled,
	)
		? "_blank"
		: fallbackTarget;
	// open link into new page when requested or if the user is clicking the favourite tab one more time
	if (
		target === "_blank" ||
		url === getCurrentHref() ||
		settings?.some(
			(setting) =>
				setting.id === USE_LIGHTNING_NAVIGATION && setting.enabled,
		)
	) {
		open(url, target);
	} else {
		performLightningRedirect(url);
	}
}

/**
 * Checks if two arrays are equal in content and order.
 * @param {Array} arr1 - First array to compare.
 * @param {Array} arr2 - Second array to compare.
 * @return {boolean} True if arrays are equal, otherwise false.
 */
function areArraysEqual(arr1, arr2) {
	return (
		(arr1 == null && arr2 == null) ||
		(arr1?.length === arr2?.length &&
			JSON.stringify(arr1) === JSON.stringify(arr2))
	);
}

const oldSettingsBySurface = new Map();
/**
 * Determines if tab settings have been updated compared to previous settings.
 * @param {string} [surface="tabs"] - Surface key for caching style settings.
 * @param {Object} settings - Current settings to compare.
 * @return {boolean} True if settings were updated, otherwise false.
 */
function wereSettingsUpdated(settings, surface = "tabs") {
	const oldSettings = oldSettingsBySurface.get(surface) ?? null;
	return (
		oldSettings == null ||
		Object.keys(settings).some(
			(key) => !areArraysEqual(oldSettings[key], settings[key]),
		)
	);
}

/**
 * Maps style IDs to their corresponding pseudo-selectors.
 * @param {string} id - The style ID
 * @return {string} The pseudo-selector string
 */
function _getPseudoSelector(id) {
	switch (id) {
		case TAB_STYLE_HOVER:
			return ":hover";
		case TAB_STYLE_TOP:
			return "::before";
		default:
			return "";
	}
}
/**
 * Returns pseudo-selector rules for Tab styles.
 * @param {Object} [param0={}] an object with the following keys
 * @param {Array} [param0.pseudoRules=[]] - Array of pseudo rules to process
 * @param {boolean} [param0.isGeneric=true] - Whether this is for generic Tab styles
 * @param {boolean} [param0.isPinned=false] - Whether this is for pinned Tab styles
 * @param {string} [param0.surface="tabs"] - UI surface to target.
 * @return {string} the css pseudo element rules
 */
function _getPseudoRules({
	pseudoRules = [],
	isGeneric = true,
	isPinned = false,
	surface = "tabs",
} = {}) {
	let result = "";
	for (const rule of pseudoRules) {
		const pseudoSelector = _getPseudoSelector(rule.id);
		const selector = getCssSelector({
			isInactive: !rule.forActive,
			isGeneric,
			pseudoElement: pseudoSelector,
			isPinned,
			surface,
		});
		result += _buildSurfaceCssRule({
			rule: getCssRule(rule.id, rule.value),
			selector,
			styleId: rule.id,
			surface,
		});
	}
	return result;
}
/**
 * Checks if a style ID requires pseudo-selector handling.
 * @param {string} id - The style ID to check
 * @return {boolean} True if this is a pseudo rule
 */
function _isPseudoRule(id) {
	return id === TAB_STYLE_HOVER || id === TAB_STYLE_TOP;
}

/**
 * Expands a selector with the descendants that should receive manage-tabs styles.
 *
 * @param {string} selector Base selector for the row.
 * @param {string[]} suffixes Descendant suffixes to append.
 * @return {string} Comma-joined selector list.
 */
function _appendSelectorSuffixes(selector, suffixes) {
	return selector
		.split(", ")
		.flatMap((baseSelector) =>
			suffixes.map((suffix) => `${baseSelector}${suffix}`),
		)
		.join(", ");
}

/**
 * Returns the manage-tabs descendants that should receive a given style.
 *
 * @param {string} styleId Style identifier.
 * @throws {Error} when styleId was not matched.
 * @return {string[]} CSS selector suffixes.
 */
function _getManageTabsTargetSuffixes(styleId) {
	switch (styleId) {
		case TAB_STYLE_TOP:
			return [];
		case TAB_STYLE_BACKGROUND:
		case TAB_STYLE_HOVER:
		case TAB_STYLE_BORDER:
			return [" > td"];
		case TAB_STYLE_COLOR:
		case TAB_STYLE_SHADOW:
		case TAB_STYLE_BOLD:
		case TAB_STYLE_ITALIC:
		case TAB_STYLE_UNDERLINE:
			return [" > td", " > td input", " > td button", " > td a"];
		default:
			throw new Error("error_required_params");
	}
}

/**
 * Builds the baseline manage-tabs reset that suppresses SLDS gray hover fills.
 *
 * @param {string} selector Base selector for the row.
 * @return {string} CSS block string.
 */
function _buildManageTabsSurfaceReset(selector) {
	const rowSelector = selector;
	const cellSelector = _appendSelectorSuffixes(selector, [" > td"]);
	const contentSelector = _appendSelectorSuffixes(selector, [
		" > td input",
		" > td button",
		" > td a",
	]);
	return `${rowSelector} { background-color: transparent !important; }${cellSelector} { background-color: inherit !important; }${contentSelector} { background-color: transparent !important; }`;
}

/**
 * Builds the base selector for a manage-tabs row bucket.
 *
 * @param {Object} [param0={}] Selector options.
 * @param {boolean} [param0.isGeneric=true] Whether the selector targets generic rows.
 * @param {boolean} [param0.isPinned=false] Whether the selector targets pinned rows.
 * @return {string} Base selector for the manage-tabs row bucket.
 */
function _getManageTabsBaseSelector({
	isGeneric = true,
	isPinned = false,
} = {}) {
	const orgTabSelector = isGeneric
		? `:not(:has(.${ORG_TAB_CLASS}))`
		: `:has(.${ORG_TAB_CLASS})`;
	const pinTabSelector = isPinned
		? `:has(.${PIN_TAB_CLASS})`
		: `:not(:has(.${PIN_TAB_CLASS}))`;
	return `tr.${EXTENSION_NAME}${orgTabSelector}${pinTabSelector}`;
}

/**
 * Builds the reset for append row so it keeps default appearance until focus.
 *
 * @param {Object} [param0={}] Selector options.
 * @param {boolean} [param0.isGeneric=true] Whether the selector targets generic rows.
 * @param {boolean} [param0.isPinned=false] Whether the selector targets pinned rows.
 * @return {string} CSS block string.
 */
function _buildManageTabsAppendRowReset({
	isGeneric = true,
	isPinned = false,
} = {}) {
	const selector = `${_getManageTabsBaseSelector({
		isGeneric,
		isPinned,
	})}[data-draggable=false]:not(:focus-within)`;
	const rowSelector = selector;
	const cellSelector = _appendSelectorSuffixes(selector, [" > td"]);
	const contentSelector = _appendSelectorSuffixes(selector, [
		" > td input",
		" > td button",
		" > td a",
	]);
	return `${rowSelector} { background-color: transparent !important; }${cellSelector} { background-color: transparent !important; }${contentSelector} { background-color: transparent !important; }`;
}

/**
 * Builds a surface-specific CSS block from a base selector and declaration string.
 *
 * @param {Object} [param0={}] Build options.
 * @param {string} [param0.rule=""] CSS declarations.
 * @param {string} [param0.selector=""] Base selector.
 * @param {string} [param0.styleId=""] Style identifier.
 * @param {string} [param0.surface="tabs"] UI surface to target.
 * @return {string} CSS block or an empty string when the rule is not valid.
 */
function _buildSurfaceCssRule({
	rule = "",
	selector = "",
	styleId = "",
	surface = "tabs",
} = {}) {
	if (selector === "" || rule === "") {
		return "";
	}
	if (surface !== "manage-tabs") {
		return `${selector} { ${rule} }`;
	}
	const targetSelector = _appendSelectorSuffixes(
		selector,
		_getManageTabsTargetSuffixes(styleId),
	);
	if (targetSelector === "") {
		return "";
	}
	return `${targetSelector} { ${rule} }`;
}
/**
 * Builds CSS rules for active/inactive tabs and separates pseudo rules.
 *
 * @param {Object} [param0={}] - an object contains the following parameters
 * @param {Object[]} [param0.list=[]] - Array of style elements to process
 * @param {boolean} [param0.isGeneric=false] - Whether this is for generic Tab styles
 * @param {boolean} [param0.isPinned=false] - Whether this is for pinned Tab styles
 * @param {string} [param0.surface="tabs"] - UI surface to target.
 *
 * @return {Object} Object containing activeCss, inactiveCss, and pseudoRules
 */
function _buildCssRules({
	list = [],
	isGeneric = false,
	isPinned = false,
	surface = "tabs",
} = {}) {
	let inactiveCss = "";
	let activeCss = "";
	const inactiveSelector = getCssSelector({
		isInactive: true,
		isGeneric,
		isPinned,
		surface,
	});
	const activeSelector = getCssSelector({
		isInactive: false,
		isGeneric,
		isPinned,
		surface,
	});
	const firstRenderableStyleId =
		list.find((element) => !_isPseudoRule(element.id))?.id ?? "";
	const inactiveRules = [];
	const activeRules = [];
	const pseudoRules = [];
	for (const element of list) {
		if (_isPseudoRule(element.id)) {
			pseudoRules.push(element);
			continue;
		}
		const rule = getCssRule(element.id, element.value);
		if (element.forActive) {
			activeRules.push(rule);
		} else {
			inactiveRules.push(rule);
		}
	}
	inactiveCss = _buildSurfaceCssRule({
		rule: inactiveRules.join(""),
		selector: inactiveSelector,
		styleId: firstRenderableStyleId,
		surface,
	});
	activeCss = _buildSurfaceCssRule({
		rule: activeRules.join(""),
		selector: activeSelector,
		styleId: firstRenderableStyleId,
		surface,
	});
	if (surface === "manage-tabs") {
		inactiveCss = `${_buildManageTabsAppendRowReset({
			isGeneric,
			isPinned,
		})}${_buildManageTabsSurfaceReset(inactiveSelector)}${inactiveCss}`;
		activeCss = `${_buildManageTabsSurfaceReset(
			activeSelector,
		)}${activeCss}`;
	}
	return { activeCss, inactiveCss, pseudoRules };
}

/**
 * Processes a style list by building CSS and appending to document head.
 *
 * @param {Object} [param0={}] - an object contains the following parameters
 * @param {Object[]} [param0.list=[]] - Array of style elements to process
 * @param {boolean} [param0.isGeneric=false] - Whether this is for generic Tab styles
 * @param {boolean} [param0.isPinned=false] - Whether this is for pinned Tab styles
 * @param {string} [param0.surface="tabs"] - UI surface to target.
 */
function _processStyleList({
	list = [],
	isGeneric = false,
	isPinned = false,
	surface = "tabs",
} = {}) {
	const { activeCss, inactiveCss, pseudoRules } = _buildCssRules({
		list,
		isGeneric,
		isPinned,
		surface,
	});
	const cssRules = `${inactiveCss}${activeCss}${_getPseudoRules({
		pseudoRules,
		isGeneric,
		isPinned,
		surface,
	})}`;
	const styleId =
		surface === "tabs"
			? `${EXTENSION_NAME}-${getPinnedSpecificKey({ isGeneric, isPinned })}`
			: `${EXTENSION_NAME}-${surface}-${getPinnedSpecificKey({
					isGeneric,
					isPinned,
				})}`;
	injectStyle(styleId, { css: cssRules });
}
/**
 * Generates and injects CSS rules based on saved tab style settings.
 *
 * - Fetches both generic and org settings and exits if unchanged.
 * - Removes any existing `<style>` elements for these keys.
 * - Builds separate CSS rules for active vs. inactive tabs.
 * - Handles pseudo-selectors (`:hover`, `::before`) for special rules.
 * - Appends the assembled `<style>` element to the document head.
 * @param {Object} [options={}] Style generation options.
 * @param {string} [options.surface="tabs"] - UI surface to target.
 * @return {Promise<void>} Resolves once styles are updated.
 */
export async function generateStyleFromSettings({ surface = "tabs" } = {}) {
	const settings = await getStyleSettings();
	if (settings == null || !wereSettingsUpdated(settings, surface)) {
		return;
	}
	oldSettingsBySurface.set(surface, settings);
	const styleLists = [
		{
			list: settings[GENERIC_TAB_STYLE_KEY],
			isGeneric: true,
			isPinned: false,
		},
		{
			list: settings[ORG_TAB_STYLE_KEY],
			isGeneric: false,
			isPinned: false,
		},
		{
			list: settings[GENERIC_PINNED_TAB_STYLE_KEY],
			isGeneric: true,
			isPinned: true,
		},
		{
			list: settings[ORG_PINNED_TAB_STYLE_KEY],
			isGeneric: false,
			isPinned: true,
		},
	];
	for (const el of styleLists) {
		if (el.list?.length > 0) {
			_processStyleList({ ...el, surface });
		}
	}
}

/**
 * Generates the HTML for a Tab row.
 *
 * @param {Object} row - The Tab data object containing label and URL.
 * @param {string} row.label - The label of the Tab.
 * @param {string} row.url - The URL of the Tab.
 * @param {string} row.org - The org of the org-specific Tab.
 *
 * @param {Object} conf - the configuration of the row
 * @param {boolean} [conf.hide=false] - True to hide the row
 * @param {boolean} [conf.isPinned=false] - True if the row is one of the pinned ones
 * @param {number} [conf.index=0] - the index of the row template to be built
 *
 * @return {HTMLElement} - The generated list item element representing the tab.
 */
export function generateRowTemplate(
	{ label = null, url = null, org = null } = {},
	{ hide = false, isPinned = false, index = 0 } = {},
) {
	const miniURL = Tab.minifyURL(url);
	const expURL = Tab.expandURL(url, getCurrentHref());
	const li = document.createElement("li");
	li.setAttribute("role", "presentation");
	li.classList.add(
		"oneConsoleTabItem",
		"tabItem",
		"slds-context-bar__item",
		"borderRight",
		"navexConsoleTabItem",
		EXTENSION_NAME,
	);
	li.draggable = "true";
	li.dataset.auraClass = "navexConsoleTabItem";
	li.dataset.rowIndex = index;
	if (hide) {
		li.style.display = "none";
	}
	const a = document.createElement("a");
	a.dataset.draggable = "true";
	a.setAttribute("role", "tab");
	a.setAttribute("title", miniURL); // popup showing where the Tab is pointing to
	a.setAttribute("aria-selected", "false");
	a.setAttribute("href", expURL);
	a.classList.add("tabHeader", "slds-context-bar__label-action");
	a.style.zIndex = 0;
	a.addEventListener("click", handleLightningLinkClick);
	li.appendChild(a);
	const span = document.createElement("span");
	span.classList.add("label", "slds-truncate");
	span.textContent = label;
	if (org != null) {
		span.classList.add(ORG_TAB_CLASS);
		span.dataset.org = org;
	}
	if (isPinned) {
		span.classList.add(PIN_TAB_CLASS);
	}
	a.appendChild(span);
	// Highlight the tab related to the current page
	if (getCurrentHref() === expURL) {
		li.classList.add("slds-is-active");
	}
	return li;
}

/**
 * Generates an SLDS-styled toast message with a specified message, success, and warning types.
 *
 * @param {string|string[]} message - The message to display in the toast.
 * @param {string} [status="success"]  - The toast type.
 * @throws {Error} Throws an error if required parameters are missing or invalid.
 * @param {string} status - The toast type.
 * @return {Promise<HTMLElement>} The generated toast container element.
 */
export async function generateSldsToastMessage(
	message,
	status = TOAST_SUCCESS,
) {
	if (message == null || message === "") {
		throw new Error(await getTranslations("error_toast_generation")); // [en] "Unable to generate Toast Message."
	}
	const toastContainer = document.createElement("div");
	const randomNumber10digits = getRng_n_digits(10);
	toastContainer.id = `${TOAST_ID}-${randomNumber10digits}`;
	toastContainer.classList.add(
		"toastContainer",
		"slds-notify_container",
		"slds-is-relative",
	);
	toastContainer.style.pointerEvents = "none";
	toastContainer.style.zIndex = "10000";
	const toast = document.createElement("div");
	toast.setAttribute("role", "alertdialog");
	toast.setAttribute("aria-describedby", "toastDescription7382:0");
	toast.setAttribute("aria-label", status);
	toast.dataset.key = status;
	toast.classList.add(
		`slds-theme--${status}`,
		"slds-notify--toast",
		"slds-notify",
		"slds-notify--toast",
		"forceToastMessage",
	);
	toast.dataset.auraClass = "forceToastMessage";
	const iconContainer = document.createElement("lightning-icon");
	iconContainer.setAttribute("icon-name", `utility:${status}`);
	iconContainer.classList.add(
		`slds-icon-utility-${status}`,
		"toastIcon",
		"slds-m-right--small",
		"slds-no-flex",
		"slds-align-top",
		"slds-icon_container",
	);
	iconContainer.style.alignSelf = "center";
	const boundarySpan = document.createElement("span");
	boundarySpan.style.cssText =
		"--sds-c-icon-color-background: var(--slds-c-icon-color-background, transparent)";
	boundarySpan.setAttribute("part", "boundary");
	const primitiveIcon = document.createElement("lightning-primitive-icon");
	primitiveIcon.setAttribute("size", "small");
	primitiveIcon.setAttribute("variant", "inverse");
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.classList.add("slds-icon", "slds-icon_small");
	svg.setAttribute("focusable", "false");
	svg.dataset.key = status;
	svg.setAttribute("aria-hidden", "true");
	svg.setAttribute("viewBox", "0 0 520 520");
	svg.setAttribute("part", "icon");
	const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute(
		"d",
		status === "success" || status === "info"
			? "M260 20a240 240 0 100 480 240 240 0 100-480zm134 180L241 355c-6 6-16 6-22 0l-84-85c-6-6-6-16 0-22l22-22c6-6 16-6 22 0l44 45a10 10 0 0015 0l112-116c6-6 16-6 22 0l22 22c7 6 7 16 0 23z"
			: "M260 20C128 20 20 128 20 260s108 240 240 240 240-108 240-240S392 20 260 20zM80 260a180 180 0 01284-147L113 364a176 176 0 01-33-104zm180 180c-39 0-75-12-104-33l251-251a180 180 0 01-147 284z",
	);
	// Assemble icon
	g.appendChild(path);
	svg.appendChild(g);
	primitiveIcon.appendChild(svg);
	boundarySpan.appendChild(primitiveIcon);
	iconContainer.appendChild(boundarySpan);
	const assistiveText = document.createElement("span");
	assistiveText.classList.add("slds-assistive-text");
	assistiveText.textContent = status;
	iconContainer.appendChild(assistiveText);
	const toastContent = document.createElement("div");
	toastContent.classList.add("toastContent", "slds-notify__content");
	const contentInner = document.createElement("div");
	contentInner.classList.add("slds-align-middle", "slds-hyphenate");
	const extensionNameTitle = document.createElement("div");
	extensionNameTitle.classList.add("slds-text-heading--small");
	extensionNameTitle.style.fontWeight = "bold";
	extensionNameTitle.style.textDecoration = "underline";
	extensionNameTitle.textContent = EXTENSION_LABEL;
	contentInner.appendChild(extensionNameTitle);
	const translatedMessage = await getTranslations(message);
	const isArrayMessage = Array.isArray(translatedMessage);
	for (const msg_split of isArrayMessage
		? translatedMessage
		: translatedMessage.split("\n")) {
		const messageSpan = document.createElement(
			isArrayMessage ? "span" : "div",
		);
		messageSpan.classList.add(
			"toastMessage",
			"slds-text-heading--small",
			"forceActionsText",
		);
		messageSpan.dataset.auraClass = "forceActionsText";
		messageSpan.textContent = isArrayMessage ? `${msg_split} ` : msg_split;
		contentInner.appendChild(messageSpan);
	}
	// Assemble the message
	toastContent.appendChild(contentInner);
	// Assemble the toast
	toast.appendChild(iconContainer);
	toast.appendChild(toastContent);
	toastContainer.appendChild(toast);
	return toastContainer;
}

/**
 * Creates and returns an abbreviation element indicating a required field.
 *
 * The function constructs an <abbr> element, applies the "slds-required" class,
 * sets the "title" attribute to "required" and the "part" attribute to "required",
 * and sets its text content to an asterisk ("*").
 *
 * @return {Promise<HTMLElement>} The <abbr> element representing the required indicator.
 */
async function generateRequired() {
	const requiredElement = document.createElement("abbr");
	requiredElement.classList.add("slds-required");
	requiredElement.setAttribute("title", await getTranslations("required"));
	requiredElement.setAttribute("part", "required");
	requiredElement.textContent = "*";
	return requiredElement;
}

/**
 * Creates an input element with specified attributes.
 *
 * @param {Object} [config={}] - Configuration object for the input.
 * @param {string} config.id - The id for the input.
 * @param {string} config.label - The label text for the input.
 * @param {string} [config.type="text"] - The type of the input element (e.g., "text", "password").
 * @param {boolean} [config.required=false] - Indicates if the input is required.
 * @param {boolean} [config.enabled=trie] - Indicates if the input is enabled.
 * @param {null} [config.placeholder=null] - Placeholder text for the input.
 * @param {null} [config.prepend=null] - Configuration for an input element to prepend.
 * @param {null} [config.append=null] - Configuration for an input element to append.
 * @param {null} [config.style=null] - Additional inline styles for the main input element.
 * @param {null} [config.value=null] - The value to be inserted in the input element.
 * @param {null} [config.title=null] - The title of the element
 * @param {boolean} [config.isTextArea=false] - True to create a textarea instead of a simple input field
 *
 * @param {Object} [translateConfig={}] - Configuration object for the translation
 * @param {boolean} [translateConfig.translateLabel=true] - True to translate the label
 * @param {boolean} [translateConfig.translatePlaceholder=true] - True to translate the placeholder
 * @param {boolean} [translateConfig.translateTitle=true] - True to translate the title
 *
 * @return {Promise<HTMLInputElement>} The created input element.
 */
async function createInputElement(
	{
		id = null,
		label = null,
		type,
		placeholder,
		required = false,
		enabled = true,
		style = null,
		value = null,
		title = null,
		isTextArea = false,
	},
	{
		translateLabel = true,
		translatePlaceholder = true,
		translateTitle = true,
		//translateValue = true
	} = {},
) {
	const [msg_tranLabel, msg_tranPlaceholder, msg_tranTitle] =
		await Promise.all([
			translateLabel ? getTranslations(label) : Promise.resolve(label),
			translatePlaceholder
				? getTranslations(placeholder)
				: Promise.resolve(placeholder),
			translateTitle ? getTranslations(title) : Promise.resolve(title),
		]);
	const input = document.createElement(isTextArea ? "textarea" : "input");
	input.classList.add("slds-input");
	input.setAttribute("part", "input");
	input.setAttribute("maxlength", "255");
	id && (input.id = id);
	if (label) {
		input.setAttribute("name", msg_tranLabel);
	}
	type && input.setAttribute("type", type);
	if (placeholder) {
		input.setAttribute("placeholder", msg_tranPlaceholder);
	}
	required && input.setAttribute("required", true);
	enabled === false && input.setAttribute("disabled", true);
	style && (input.style = style);
	value && (input.value = value);
	if (title) {
		input.setAttribute("title", msg_tranTitle);
	}
	return input;
}
/**
 * Generates a customizable input element wrapped in a Salesforce-styled form structure.
 * - Dynamically generates a unique `id` for the input using `getRng_n_digits(10)`.
 * - Wraps the input in a Salesforce-styled stacked form element.
 * - Supports additional inputs before (`prepend`) or after (`append`) the main input.
 * - Applies optional attributes like `placeholder`, `required`, and `style`.
 * - Maintains Salesforce Lightning Design System (SLDS) styling conventions.
 *
 * @param {Object} [config={}] - Configuration object for the input.
 * @param {*} config.label - The label text for the input.
 * @param {string} [config.type="text"] - The type of the input element (e.g., "text", "password").
 * @param {boolean} [config.required=false] - Indicates if the input is required.
 * @param {null} [config.placeholder=null] - Placeholder text for the input.
 * @param {null} [config.prepend=null] - Configuration for an input element to prepend.
 * @param {null} [config.append=null] - Configuration for an input element to append.
 * @param {null} [config.style=null] - Additional inline styles for the main input element.
 * @param {null} [config.value=null] - The value to be inserted in the input element.
 * @param {null} [config.title=null] - The title of the element
 * @param {boolean} [config.isTextArea=false] - True to create a textarea instead of a simple input field
 *
 * @param {Object} [translateConfig={}] - Configuration object for the translation
 * @param {boolean} [translateConfig.translateLabel=true] - True to translate the label
 * @param {boolean} [translateConfig.translatePlaceholder=true] - True to translate the placeholder
 * @param {boolean} [translateConfig.translateTitle=true] - True to translate the title
 *
 * @return {Promise<Object>} - An object containing:
 *   - `inputParent`: The parent `div` containing the entire input structure.
 *   - `inputContainer`: The main input element.
 */
async function generateInput(
	{
		label,
		type = "text",
		required = false,
		placeholder = null,
		prepend = null,
		append = null,
		style = null,
		value = null,
		title = null,
		isTextArea = false,
	} = {},
	{
		translateLabel = true,
		translatePlaceholder = true,
		translateTitle = true,
		//translateValue = true
	} = {},
) {
	const options = { translateLabel, translatePlaceholder, translateTitle };
	const inputParent = document.createElement("div");
	inputParent.setAttribute("name", "input");
	const formElement = document.createElement("div");
	formElement.classList.add("slds-form-element", "slds-form-element_stacked");
	formElement.setAttribute("variant", "label-stacked");
	inputParent.appendChild(formElement);
	const exportParts = document.createElement("div");
	exportParts.setAttribute(
		"exportparts",
		"input-text, input-container, input, required",
	);
	exportParts.setAttribute("variant", "label-stacked");
	formElement.appendChild(exportParts);
	const formElementLabel = document.createElement("div");
	formElementLabel.classList.add("slds-form-element__label", "slds-no-flex");
	formElementLabel.setAttribute("part", "input-text");
	formElementLabel.style.display = "unset"; // makes the elements inside have full width
	exportParts.appendChild(formElementLabel);
	const inputId = `${EXTENSION_NAME}-${getRng_n_digits(10)}`;
	const labelElement = document.createElement("label");
	labelElement.classList.add("slds-form-element__label", "slds-no-flex");
	labelElement.setAttribute("for", inputId);
	formElementLabel.appendChild(labelElement);
	if (required) {
		labelElement.appendChild(await generateRequired());
	}
	let msg_label = label;
	if (translateLabel) {
		msg_label = await getTranslations(label);
	}
	labelElement.append(msg_label);
	const inputWrapper = document.createElement("div");
	inputWrapper.classList.add("slds-form-element__control", "slds-grow");
	inputWrapper.setAttribute("part", "input-container");
	inputWrapper.setAttribute("type", type);
	formElementLabel.appendChild(inputWrapper);
	if (prepend != null) {
		const prepChild = await createInputElement(prepend, options);
		inputWrapper.appendChild(prepChild);
	}
	const inputContainer = await createInputElement(
		{
			id: inputId,
			label,
			type,
			placeholder,
			required,
			style,
			value,
			title,
			isTextArea,
		},
		options,
	);
	inputWrapper.appendChild(inputContainer);
	if (append != null) {
		const appChild = await createInputElement(append, options);
		inputWrapper.appendChild(appChild);
	}
	return { inputParent, inputContainer };
}

/**
 * Generates a customizable Salesforce-styled section with a title and a layout structure.
 *
 * @param {string} sectionTitle - The title of the section to be displayed.
 *
 * @return {Promise<Object>} - An object containing:
 *   - `section`: The root `records-record-layout-section` element that wraps the section.
 *   - `divParent`: A container div element for additional content inside the section.
 *
 * - Creates a `records-record-layout-section` component with a nested layout adhering to Salesforce's design standards.
 * - Includes a section title styled with SLDS (Salesforce Lightning Design System).
 * - Builds a nested grid layout inside the section for content organization.
 * - Adds empty slots (`divParent` and cloned `borderSpacer`) for future customization or dynamic content injection.
 */
export async function generateSection(sectionTitle = null) {
	const section = document.createElement("records-record-layout-section");
	section.setAttribute("lwc-692i7qiai51-host", "");
	if (sectionTitle != null) {
		const newDiv = document.createElement("div");
		newDiv.setAttribute("lwc-mlenr16lk9", "");
		newDiv.classList.add("slds-card__body", "slds-card__body_inner");
		section.appendChild(newDiv);
		const innerDiv = document.createElement("div");
		innerDiv.setAttribute("lwc-mlenr16lk9", "");
		innerDiv.classList.add(
			"section-layout-container",
			"slds-section",
			"slds-is-open",
		);
		newDiv.appendChild(innerDiv);
		const h3 = document.createElement("h3");
		h3.setAttribute("lwc-mlenr16lk9", "");
		h3.classList.add(
			"label",
			"slds-section__title",
			"slds-truncate",
			"slds-p-around_x-small",
			"slds-theme_shade",
		);
		innerDiv.appendChild(h3);
		const span = document.createElement("span");
		span.setAttribute("lwc-mlenr16lk9", "");
		span.classList.add("slds-truncate");
		const tranSectionTitle = await getTranslations(sectionTitle);
		span.setAttribute("title", tranSectionTitle);
		span.textContent = tranSectionTitle;
		h3.appendChild(span);
	}
	const progressiveContainer = document.createElement("div");
	progressiveContainer.classList.add(
		"section-content",
		"slds-size_1-of-1",
		"slds-grid",
	);
	section.appendChild(progressiveContainer);
	const borderSpacer = document.createElement("div");
	borderSpacer.classList.add("column", "flex-width");
	borderSpacer.setAttribute("slot", "columns");
	progressiveContainer.appendChild(borderSpacer);
	const columns = document.createElement("div");
	columns.classList.add(
		"slds-col",
		"slds-p-horizontal_small",
		"slds-p-vertical_x-small",
	);
	borderSpacer.appendChild(columns);
	const gridCols = document.createElement("div");
	gridCols.classList.add("slds-grid", "slds-col", "slds-has-flexi-truncate");
	gridCols.setAttribute("role", "listitem");
	columns.appendChild(gridCols);
	const gridStack = document.createElement("div");
	gridStack.classList.add("slds-grid", "slds-size_1-of-1", "label-stacked");
	gridCols.appendChild(gridStack);
	const hanger = document.createElement("div");
	hanger.classList.add("slds-size_1-of-1", "field_textarea");
	gridStack.appendChild(hanger);
	const divParent = document.createElement("div");
	progressiveContainer.appendChild(divParent);
	progressiveContainer.appendChild(borderSpacer.cloneNode(true));
	return { section, divParent };
}

/**
 * Handles modal keyboard shortcuts and unregisters the active listener.
 *
 * @param {KeyboardEvent} event Keydown event.
 * @param {{ click: () => void }} closeButton Modal close button.
 * @param {{ click: () => void }} saveButton Modal save button.
 * @param {(event: KeyboardEvent) => void} listener Registered listener reference.
 */
function handleModalShellKeydown(event, closeButton, saveButton, listener) {
	switch (event.key) {
		case "Escape":
			closeButton.click();
			break;
		case "Enter":
			saveButton.click();
			break;
		default:
			return;
	}
	document.removeEventListener?.("keydown", listener);
}

/**
 * Returns the value of the currently selected radio button.
 *
 * @param {Array<{ checked: boolean; value: string }>} allRadioInputs Radio inputs.
 * @return {string|undefined} Checked input value, if any.
 */
function getSelectedRadioButtonValueFromInputs(allRadioInputs) {
	return allRadioInputs.find((inp) => inp.checked)?.value;
}

/**
 * Updates Select/Unselect controls and selected-tab counter.
 *
 * @param {Object} state Selection controls.
 * @param {Array<{ checked: boolean }>} state.checkboxes Checkbox elements.
 * @param {{ textContent: string | number }} state.tabCounter Counter element.
 * @param {{ setAttribute: (name: string, value: string | boolean) => void; removeAttribute: (name: string) => void }} state.selectAllButton Select-all button.
 * @param {{ setAttribute: (name: string, value: string | boolean) => void; removeAttribute: (name: string) => void; hasAttribute: (name: string) => boolean }} state.unselectAllButton Unselect-all button.
 * @param {{ setAttribute: (name: string, value: string | boolean) => void; removeAttribute: (name: string) => void }} state.saveButton Save button.
 */
function updateSelectAllButtonTextState({
	checkboxes,
	tabCounter,
	selectAllButton,
	unselectAllButton,
	saveButton,
} = {}) {
	if (
		checkboxes == null ||
		tabCounter == null ||
		selectAllButton == null ||
		unselectAllButton == null ||
		saveButton == null
	) {
		return;
	}
	const checkedCount = checkboxes.filter((cb) => cb.checked).length;
	tabCounter.textContent = checkedCount;
	if (checkedCount === checkboxes.length) {
		selectAllButton.setAttribute("disabled", true);
	} else {
		selectAllButton.removeAttribute("disabled");
	}
	if (checkedCount === 0) {
		unselectAllButton.setAttribute("disabled", true);
	} else {
		unselectAllButton.removeAttribute("disabled");
	}
	if (unselectAllButton.hasAttribute("disabled")) {
		saveButton.setAttribute("disabled", true);
	} else {
		saveButton.removeAttribute("disabled");
	}
}

/**
 * Resolves selected-tab payload for export modal.
 *
 * @param {Object} options Selection options.
 * @param {Array<unknown>} options.tabs Available tabs.
 * @param {Array<{ checked: boolean; dataset: { tabIndex: string } }>} options.checkboxes Checkbox nodes.
 * @param {{ hasAttribute: (name: string) => boolean }} options.selectAllButton Select-all button.
 * @return {{ selectedAll: boolean; tabs: Array<unknown> }} Selection result.
 */
function getSelectedTabsFromModalSelection({
	tabs,
	checkboxes,
	selectAllButton,
} = {}) {
	const selectedAll = selectAllButton.hasAttribute("disabled");
	const selectedTabs = selectedAll
		? tabs
		: checkboxes
				.filter((checkbox) => checkbox.checked)
				.map(
					(checkbox) =>
						tabs[Number.parseInt(checkbox.dataset.tabIndex)],
				);
	return {
		selectedAll,
		tabs: selectedTabs,
	};
}

/**
 * Completes the confirmation promise exactly once.
 *
 * @param {boolean} value User choice.
 * @param {{ value: boolean }} isResolvedRef Mutable resolved flag.
 * @param {{
 *   __awsfCleanupModalShell__?: () => void;
 *   remove: () => void;
 * }} modalParent Prompt root node.
 * @param {(value: unknown) => void} resolve Promise resolver.
 */
function finishSldsConfirm(value, isResolvedRef, modalParent, resolve) {
	if (isResolvedRef.value) {
		return;
	}
	isResolvedRef.value = true;
	modalParent.__awsfCleanupModalShell__?.() ?? modalParent.remove();
	resolve(value);
}

/**
 * Creates an SLDS footer button for custom prompt choices.
 *
 * @param {Object} options Button options.
 * @param {HTMLElement} options.buttonContainer Container receiving the button.
 * @param {string} options.label Already translated button label.
 * @param {HTMLElement | null} [options.beforeElement=null] Element to insert before.
 * @return {HTMLButtonElement} Created button.
 */
function createSldsPromptChoiceButton({
	buttonContainer,
	label,
	beforeElement = null,
}) {
	const button = document.createElement("button");
	button.classList.add(
		"slds-button",
		"slds-button_neutral",
		"uiButton--neutral",
		"uiButton",
		"forceActionButton",
	);
	button.setAttribute("aria-live", "off");
	button.setAttribute("type", "button");
	button.setAttribute("title", label);
	button.setAttribute("aria-label", "");
	button.dataset.auraClass = "uiButton forceActionButton";
	if (typeof beforeElement?.before === "function") {
		beforeElement.before(button);
	} else {
		buttonContainer.appendChild(button);
	}
	const span = document.createElement("span");
	span.classList.add("label", "bBody");
	span.setAttribute("dir", "ltr");
	span.textContent = label;
	button.appendChild(span);
	return button;
}

/**
 * Builds the shared SLDS modal shell used by Salesforce-style dialogs.
 *
 * @param {Object} [options={}] - Modal configuration.
 * @param {string} [options.modalTitle=""] - Already translated modal title.
 * @param {string} [options.closeButtonLabel=""] - Already translated close button title.
 * @param {string} [options.cancelButtonLabel=""] - Already translated cancel button label.
 * @param {string} [options.confirmButtonLabel=""] - Already translated confirm button label.
 * @param {boolean} [options.showRequiredInfo=true] - Whether to render the required legend container.
 * @return {Object} Core modal elements that callers can customize further.
 */
function createSldsModalShell({
	modalTitle = "",
	closeButtonLabel = "",
	cancelButtonLabel = "",
	confirmButtonLabel = "",
	showRequiredInfo = true,
} = {}) {
	const modalParent = document.createElement("div");
	modalParent.id = MODAL_ID;
	modalParent.classList.add(
		"DESKTOP",
		"uiModal--medium",
		"uiModal--recordActionWrapper",
		"uiModal",
		"forceModal",
		"open",
		"active",
	);
	modalParent.dataset.auraClass =
		"uiModal--medium uiModal--recordActionWrapper uiModal forceModal";
	modalParent.setAttribute("aria-hidden", "false");
	modalParent.style.display = "block";
	modalParent.style.zIndex = "9001";
	const awsfStyle = injectStyle("awsf-modal-style", {
		css: `.${HIDDEN_CLASS} { display:none; visibility:hidden; } .${EXTENSION_NAME} :is([disabled=true], td[data-draggable=false]) { cursor: not-allowed !important; pointer-events: painted; }`,
	});
	modalParent.appendChild(awsfStyle);
	const backdropDiv = document.createElement("div");
	backdropDiv.setAttribute("tabindex", "-1");
	backdropDiv.classList.add(
		"modal-glass",
		"slds-backdrop",
		"fadein",
		"slds-backdrop_open",
	);
	backdropDiv.style.opacity = "0.8";
	backdropDiv.style.zIndex = "9001";
	modalParent.appendChild(backdropDiv);
	const dialog = document.createElement("div");
	dialog.setAttribute("role", "dialog");
	dialog.setAttribute("tabindex", "-1");
	dialog.setAttribute("aria-modal", "true");
	dialog.classList.add("panel", "slds-modal", "slds-fade-in-open");
	dialog.style.opacity = "1";
	dialog.setAttribute(
		"aria-label",
		`${EXTENSION_LABEL}${
			modalTitle != null && modalTitle !== "" ? ": " + modalTitle : ""
		}`,
	);
	modalParent.appendChild(dialog);
	const modalContainer = document.createElement("div");
	modalContainer.classList.add("modal-container", "slds-modal__container");
	dialog.appendChild(modalContainer);
	const modalHeader = document.createElement("div");
	modalHeader.classList.add(
		"modal-header",
		"slds-modal__header",
		"empty",
		"slds-modal__header_empty",
	);
	modalContainer.appendChild(modalHeader);
	const closeButton = document.createElement("button");
	closeButton.setAttribute("type", "button");
	closeButton.setAttribute("title", closeButtonLabel);
	closeButton.classList.add(
		"slds-button",
		"slds-button_icon",
		"slds-modal__close",
		"closeIcon",
		"slds-button_icon-bare",
	);
	modalHeader.appendChild(closeButton);
	let keyDownListener = null;
	/**
	 * Removes modal shell and unregisters document listener.
	 *
	 * @return {void}
	 */
	function closeModalShell() {
		if (keyDownListener != null) {
			document.removeEventListener?.("keydown", keyDownListener);
		}
		modalParent.remove();
	}
	modalParent.__awsfCleanupModalShell__ = closeModalShell;
	closeButton.addEventListener("click", closeModalShell);
	backdropDiv.addEventListener("click", () => closeButton.click());
	const closeIcon = document.createElement("lightning-primitive-icon");
	closeIcon.setAttribute("variant", "bare");
	closeButton.appendChild(closeIcon);
	const closeSvg = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"svg",
	);
	closeSvg.setAttribute("focusable", "false");
	closeSvg.setAttribute("aria-hidden", "true");
	closeSvg.setAttribute("viewBox", "0 0 520 520");
	closeSvg.classList.add("slds-button__icon", "slds-button__icon_large");
	closeIcon.appendChild(closeSvg);
	const closeGroupElement = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"g",
	);
	closeSvg.appendChild(closeGroupElement);
	const closePath = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"path",
	);
	closePath.setAttribute(
		"d",
		"M310 254l130-131c6-6 6-15 0-21l-20-21c-6-6-15-6-21 0L268 212a10 10 0 01-14 0L123 80c-6-6-15-6-21 0l-21 21c-6 6-6 15 0 21l131 131c4 4 4 10 0 14L80 399c-6 6-6 15 0 21l21 21c6 6 15 6 21 0l131-131a10 10 0 0114 0l131 131c6 6 15 6 21 0l21-21c6-6 6-15 0-21L310 268a10 10 0 010-14z",
	);
	closeGroupElement.appendChild(closePath);
	const assistiveText = document.createElement("span");
	assistiveText.classList.add("slds-assistive-text");
	assistiveText.textContent = closeButtonLabel;
	closeButton.appendChild(assistiveText);
	const modalBody = document.createElement("div");
	modalBody.id = `${MODAL_ID}-content`;
	modalBody.classList.add(
		"modal-body",
		"scrollable",
		"slds-modal__content",
		"slds-p-around_medium",
	);
	modalBody.style.maxHeight = "65%";
	modalBody.dataset.scopedScroll = "true";
	modalContainer.appendChild(modalBody);
	const viewModeDiv = document.createElement("div");
	viewModeDiv.classList.add(
		"windowViewMode-normal",
		"oneRecordActionWrapper",
		"isModal",
		"active",
		"lafPageHost",
	);
	viewModeDiv.dataset.auraClass = "lafPageHost";
	modalBody.appendChild(viewModeDiv);
	const actionWrapperDiv = document.createElement("form");
	actionWrapperDiv.classList.add(
		"isModal",
		"inlinePanel",
		"oneRecordActionWrapper",
	);
	actionWrapperDiv.dataset.auraClass = "oneRecordActionWrapper";
	viewModeDiv.appendChild(actionWrapperDiv);
	const actionBodyDiv = document.createElement("div");
	actionBodyDiv.classList.add("actionBody");
	actionWrapperDiv.appendChild(actionBodyDiv);
	const fieldContainerDiv = document.createElement("div");
	fieldContainerDiv.classList.add(
		"slds-clearfix",
		"groupDependentFieldEnabled",
		"allow-horizontal-form",
		"wide-input-break",
		"full-width",
		"forceDetailPanelDesktop",
		"slds-p-bottom--none",
	);
	fieldContainerDiv.dataset.auraClass = "forceDetailPanelDesktop";
	actionBodyDiv.appendChild(fieldContainerDiv);
	const article = document.createElement("article");
	article.setAttribute("aria-describedby", modalBody.id);
	fieldContainerDiv.appendChild(article);
	const titleContainer = document.createElement("div");
	titleContainer.classList.add(
		"slds-p-around--medium",
		"slds-text-heading--medium",
	);
	titleContainer.style.textAlign = "center";
	titleContainer.style.display = "flex";
	titleContainer.style.alignItems = "center";
	titleContainer.style.justifyContent = "center";
	modalHeader.appendChild(titleContainer);
	const awsIcon = document.createElement("img");
	awsIcon.src = BROWSER.runtime.getURL("assets/icons/awsf-128.png");
	awsIcon.alt = EXTENSION_LABEL;
	awsIcon.style.height = "2rem";
	titleContainer.appendChild(awsIcon);
	const heading = document.createElement("h2");
	heading.id = `${MODAL_ID}-title`;
	heading.textContent = modalTitle;
	heading.style.marginLeft = "0.5rem";
	titleContainer.appendChild(heading);
	article.setAttribute("aria-labelledby", heading.id);
	let legend = null;
	if (showRequiredInfo) {
		legend = document.createElement("div");
		legend.classList.add("required-legend", "slds-p-top--none");
		article.appendChild(legend);
		const abbr = document.createElement("abbr");
		abbr.classList.add("slds-required");
		abbr.textContent = "*";
		legend.appendChild(abbr);
	}
	const footerContainer = document.createElement("div");
	footerContainer.classList.add("inlineFooter");
	footerContainer.style.borderTop =
		"var(--slds-g-sizing-border-2, var(--lwc-borderWidthThick, 2px)) solid var(--slds-g-color-border-1, var(--lwc-colorBorder, rgb(229, 229, 229)))";
	modalContainer.appendChild(footerContainer);
	const buttonContainerDiv = document.createElement("div");
	buttonContainerDiv.classList.add(
		"button-container",
		"slds-text-align_center",
		"forceRecordEditActions",
	);
	buttonContainerDiv.dataset.auraClass = "forceRecordEditActions";
	footerContainer.appendChild(buttonContainerDiv);
	const actionsContainerDiv = document.createElement("div");
	actionsContainerDiv.classList.add("actionsContainer");
	buttonContainerDiv.appendChild(actionsContainerDiv);
	const buttonContainerInnerDiv = document.createElement("div");
	buttonContainerInnerDiv.classList.add("button-container-inner");
	actionsContainerDiv.appendChild(buttonContainerInnerDiv);
	const cancelButton = document.createElement("button");
	cancelButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"uiButton--neutral",
		"uiButton",
		"forceActionButton",
	);
	cancelButton.setAttribute("aria-live", "off");
	cancelButton.setAttribute("type", "button");
	cancelButton.setAttribute("title", cancelButtonLabel);
	cancelButton.setAttribute("aria-label", "");
	cancelButton.dataset.auraClass = "uiButton forceActionButton";
	buttonContainerInnerDiv.appendChild(cancelButton);
	cancelButton.addEventListener("click", () => closeButton.click());
	const cancelSpan = document.createElement("span");
	cancelSpan.classList.add("label", "bBody");
	cancelSpan.setAttribute("dir", "ltr");
	cancelSpan.textContent = cancelButtonLabel;
	cancelButton.appendChild(cancelSpan);
	const saveButton = document.createElement("button");
	saveButton.id = `${MODAL_ID}-save-btn`;
	saveButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"uiButton--brand",
		"uiButton",
		"forceActionButton",
	);
	saveButton.setAttribute("aria-live", "off");
	saveButton.setAttribute("type", "submit");
	saveButton.setAttribute("title", confirmButtonLabel);
	saveButton.setAttribute("aria-label", "");
	saveButton.dataset.auraClass = "uiButton forceActionButton";
	buttonContainerInnerDiv.appendChild(saveButton);
	const saveSpan = document.createElement("span");
	saveSpan.classList.add("label", "bBody");
	saveSpan.setAttribute("dir", "ltr");
	saveSpan.textContent = confirmButtonLabel;
	saveButton.appendChild(saveSpan);
	keyDownListener = (event) => {
		handleModalShellKeydown(
			event,
			closeButton,
			saveButton,
			keyDownListener,
		);
	};
	document.addEventListener("keydown", keyDownListener);
	return {
		modalParent,
		article,
		saveButton,
		closeButton,
		cancelButton,
		buttonContainer: buttonContainerInnerDiv,
		modalBody,
		legend,
	};
}

/**
 * Generates a Salesforce Lightning Design System (SLDS)-styled modal dialog.
 *
 * @param {string} modalTitle - The title of the modal.
 * @param {string} [saveButtonLabel="continue"] The text to translate to use for the submit button
 * @param {string} [cancelButtonLabel="cancel"] The text to translate to use for the cancel button.
 * @return {Promise<Object>} An object containing key elements of the modal:
 * - modalParent: The main modal container element.
 * - article: The content area within the modal.
 * - saveButton: The save button element for user actions.
 * - closeButton: The close button element for closing the modal.
 * - cancelButton: The cancel button element for closing the modal.
 * - buttonContainer: The container for the footer of the modal
 */
export async function generateSldsModal({
	modalTitle = "",
	saveButtonLabel = "continue",
	cancelButtonLabel = "cancel",
	explainer = null,
} = {}) {
	const [msg_cancelClose, msg_cancel, msg_continue, req_info, explainerKey] =
		await getTranslations([
			"cancel_close",
			cancelButtonLabel,
			saveButtonLabel,
			"required_info",
			explainer,
		]);
	const {
		modalParent,
		article,
		saveButton,
		closeButton,
		cancelButton,
		buttonContainer,
		legend,
	} = createSldsModalShell({
		modalTitle,
		closeButtonLabel: msg_cancelClose,
		cancelButtonLabel: msg_cancel,
		confirmButtonLabel: msg_continue,
	});
	if (explainer != null) {
		const explainerEl = document.createElement("span");
		explainerEl.textContent = explainerKey;
		explainerEl.style.display = "flex";
		explainerEl.style.justifyContent = "center";
		explainerEl.style.textAlign = "center";
		explainerEl.classList.add(
			"slds-p-around_medium",
			"slds-p-bottom--none",
		);
		article.prepend(explainerEl);
	}
	legend?.append(req_info);
	return {
		modalParent,
		article,
		saveButton,
		closeButton,
		cancelButton,
		buttonContainer,
	};
}

/**
 * Generates a synchronous Salesforce-style prompt modal with translated text
 * already provided by the caller.
 *
 * @param {Object} [options={}] - Prompt configuration.
 * @param {string} [options.modalTitle=""] - Already translated modal title.
 * @param {string} [options.bodyText=""] - Already translated modal body.
 * @param {string} [options.confirmButtonLabel=""] - Already translated confirm button label.
 * @param {string} [options.cancelButtonLabel=""] - Already translated cancel button label.
 * @param {string} [options.closeButtonLabel=""] - Already translated close button label.
 * @return {Object} Prompt modal elements.
 */
function generateSldsPromptModal({
	modalTitle = "",
	bodyText = "",
	confirmButtonLabel = "",
	cancelButtonLabel = "",
	closeButtonLabel = "",
} = {}) {
	const {
		modalParent,
		article,
		saveButton,
		closeButton,
		cancelButton,
		buttonContainer,
		modalBody,
	} = createSldsModalShell({
		modalTitle,
		closeButtonLabel,
		cancelButtonLabel,
		confirmButtonLabel,
		showRequiredInfo: false,
	});
	saveButton.setAttribute("type", "button");
	modalBody.setAttribute("aria-label", bodyText);
	for (const bodyPart of bodyText.split("\n")) {
		const bodyParagraph = document.createElement("p");
		bodyParagraph.classList.add(
			"slds-text-body_regular",
			"slds-text-align_center",
		);
		bodyParagraph.style.margin = "0";
		bodyParagraph.textContent = bodyPart;
		article.appendChild(bodyParagraph);
	}
	article.style.padding = "1em";
	return {
		modalParent,
		article,
		modalBody,
		saveButton,
		closeButton,
		cancelButton,
		buttonContainer,
	};
}

/**
 * Generates a group of radio button inputs wrapped in a container <div>.
 *
 * @param {string} name - The name attribute for all radio inputs, grouping them.
 * @param {Object} [radio0def] - Definition for the first radio button.
 * @param {string|null} [radio0def.id=null] - The id attribute for the radio input.
 * @param {string|null} [radio0def.value=null] - The value attribute for the radio input.
 * @param {string|null} [radio0def.label=null] - The label text for the radio button.
 * @param {boolean} [radio0def.checked=false] - Whether this radio button is checked by default.
 * @param {Object} [radio1def] - Definition for the second radio button (same shape as radio0def).
 * @param {string|null} [radio1def.id=null] - The id attribute for the radio input.
 * @param {string|null} [radio1def.value=null] - The value attribute for the radio input.
 * @param {string|null} [radio1def.label=null] - The label text for the radio button.
 * @param {boolean} [radio1def.checked=false] - Whether this radio button is checked by default.
 * @param {...Object} otherRadioDefs - Additional radio button definitions.
 *
 * @return {{ radioGroup: HTMLDivElement, getSelectedRadioButtonValue: () => string|undefined }}
 *   An object containing:
 *   - radioGroup: the container <div> element with all radio buttons appended.
 *   - getSelectedRadioButtonValue: a function that returns the value of the currently selected radio button or undefined if none selected.
 */
export function generateRadioButtons(
	name,
	{
		id: radio0Id = null,
		value: radio0Value = null,
		label: radio0Label = null,
		checked: radio0Checked = false,
	} = {},
	{
		id: radio1Id = null,
		value: radio1Value = null,
		label: radio1Label = null,
		checked: radio1Checked = false,
	} = {},
	...otherRadioDefs
) {
	const radio0def = {
		id: radio0Id,
		value: radio0Value,
		label: radio0Label,
		checked: radio0Checked,
	};
	const radio1def = {
		id: radio1Id,
		value: radio1Value,
		label: radio1Label,
		checked: radio1Checked,
	};
	const allRadioInputs = [];
	const radioGroup = document.createElement("div");
	otherRadioDefs.push(radio0def, radio1def);
	for (const raddef of otherRadioDefs) {
		const innerSpan = document.createElement("span");
		const radio = document.createElement("input");
		radio.type = "radio";
		radio.name = name;
		radio.id = raddef.id;
		radio.value = raddef.value;
		radio.checked = raddef.checked;
		allRadioInputs.push(radio);
		innerSpan.appendChild(radio);
		const labelEl = document.createElement("label");
		labelEl.for = radio.id;
		labelEl.textContent = raddef.label;
		labelEl.style.marginLeft = "0.5em";
		innerSpan.appendChild(labelEl);
		radioGroup.appendChild(innerSpan);
	}
	return {
		radioGroup,
		getSelectedRadioButtonValue: () =>
			getSelectedRadioButtonValueFromInputs(allRadioInputs),
	};
}

/**
 * Generates and opens a modal dialog for entering another Salesforce Org's information.
 *
 * @param {Object} options - An object containing optional parameters:
 * @param {string|null} [options.label=null] - The label for the modal. Defaults to a label fetched from saved tabs if not provided.
 * @param {string|null} [options.url=null] - The URL for the page to open in another organization.
 * @param {string|null} [options.org=null] - The org of the current page.
 * @return {Promise<Object>} An object containing key elements of the modal:
 * - modalParent: The main modal container element.
 * - saveButton: The save button element for user actions.
 * - closeButton: The close button element for closing the modal.
 * - inputContainer: The container element for the org link input field.
 */
export async function generateOpenOtherOrgModal({
	label = null,
	url = null,
	org = null,
} = {}) {
	const [modalTitle, open_here, open_new_tab] = await getTranslations([
		label ?? "where_to",
		"open_here",
		"open_new_tab",
	]);
	const [
		{ modalParent, article, saveButton, closeButton },
		{ section, divParent },
		{ inputParent, inputContainer },
	] = await Promise.all([
		generateSldsModal({
			modalTitle,
		}),
		generateSection("other_org_info"),
		generateInput({
			label: "org_link",
			type: "text",
			required: true,
			placeholder: "other_org_placeholder",
			style: "width: 100%; height: 3em; resize: horizontal; word-break: break-all; overflow-y: hidden; white-space: nowrap;",
			isTextArea: true,
			value: org,
		}),
	]);
	divParent.style.width = "100%"; // makes the elements inside have full width
	divParent.style.display = "flex";
	divParent.style.alignItems = "center";
	article.appendChild(section);
	const httpsSpan = document.createElement("span");
	httpsSpan.append(HTTPS);
	httpsSpan.style.height = "1.5em";
	divParent.appendChild(httpsSpan);
	divParent.appendChild(inputParent);
	const linkEnd = document.createElement("span");
	linkEnd.append(
		`${LIGHTNING_FORCE_COM}${
			url.startsWith("/") ? "" : SETUP_LIGHTNING
		}${url}`,
	);
	linkEnd.style.width = "fit-content";
	linkEnd.style.height = "1.5em";
	linkEnd.style.wordBreak = "break-all";
	linkEnd.style.overflow = "hidden";
	divParent.appendChild(linkEnd);
	// create radio button to let the user pick where to open the link
	const { radioGroup, getSelectedRadioButtonValue } = generateRadioButtons(
		`${EXTENSION_NAME}-where-open-link`,
		{
			id: `${EXTENSION_NAME}-radio-top`,
			value: "_top",
			label: open_here,
		},
		{
			id: `${EXTENSION_NAME}-radio-blank`,
			value: "_blank",
			label: open_new_tab,
			checked: true,
		},
	);
	radioGroup.style.display = "flex";
	radioGroup.style.flexDirection = "column";
	radioGroup.style.alignItems = "center";
	article.appendChild(radioGroup);
	return {
		modalParent,
		saveButton,
		closeButton,
		inputContainer,
		getSelectedRadioButtonValue,
	};
}

/**
 * Generates an SLDS file input component with configurable file selection and drag-and-drop support.
 *
 * Depending on the parameters, this function constructs a complex DOM structure styled with SLDS classes.
 * It supports enabling/disabling drag-and-drop, preventing file selection, and toggling single or multiple file uploads.
 *
 * @param {string} wrapperId - The ID for the wrapper element that contains the file input.
 * @param {string} inputElementId - The ID for the input element.
 * @param {string} acceptedType - A string specifying the file types allowed (e.g., "image/*", ".pdf").
 * @param {boolean} [singleFile=false] - Flag indicating if only one file is allowed for upload.
 * @param {boolean} [allowDrop=true] - Flag indicating if file drop is allowed.
 * @param {boolean} [preventFileSelection=false] - Flag indicating if file selection should be prevented.
 * @param {boolean} [required=true] - Flag indicating if the file input is required.
 * @throws {Error} Throws an error if both `allowDrop` is false and `preventFileSelection` is true.
 * @throws {Error} Throws an error if required parameters are missing.
 * @return {Promise<{ fileInputWrapper: HTMLElement, inputContainer: HTMLInputElement }>} An object containing:
 *   - fileInputWrapper: The wrapper element for the entire file input component.
 *   - inputContainer: The actual file input element.
 */
export async function generateSldsFileInput(
	wrapperId,
	inputElementId,
	acceptedType,
	singleFile = false,
	allowDrop = true,
	preventFileSelection = false,
	required = true,
) {
	if (
		(!allowDrop && preventFileSelection) ||
		wrapperId == null ||
		wrapperId === "" ||
		inputElementId == null ||
		inputElementId === "" ||
		acceptedType == null ||
		acceptedType === ""
	) {
		throw new Error("error_required_params");
	}
	const [msg_file, msg_files, msg_upload, msg_drop, msg_or_drop] =
		await getTranslations(["file", "files", "upload", "drop", "or_drop"]);
	const fileInputWrapper = document.createElement("div");
	fileInputWrapper.id = wrapperId;
	fileInputWrapper.classList.add(
		"previewMode",
		"MEDIUM",
		"forceRelatedListPreview",
	);
	fileInputWrapper.dataset.auraClass = "forceRelatedListPreview";
	fileInputWrapper.style.width = "100%";
	const innerDiv = document.createElement("div");
	fileInputWrapper.appendChild(innerDiv);
	const cardBodyDiv = document.createElement("div");
	cardBodyDiv.classList.add(
		"slds-card__body_inner",
		"forceContentFileDroppableZone",
		"forceContentRelatedListPreviewFileList",
	);
	cardBodyDiv.dataset.auraClass =
		"forceContentFileDroppableZone forceContentRelatedListPreviewFileList";
	innerDiv.appendChild(cardBodyDiv);
	const uploadAssistive = `${msg_upload} ${
		singleFile ? msg_file : msg_files
	}`;
	if (preventFileSelection && allowDrop) {
		const fileSelectorDiv = document.createElement("div");
		fileSelectorDiv.classList.add(
			"slds-file-selector",
			"slds-file-selector--integrated",
			"slds-file-selector--integrated",
		);
		cardBodyDiv.appendChild(fileSelectorDiv);
		const dropzoneDiv = document.createElement("div");
		dropzoneDiv.classList.add(
			"slds-file-selector__dropzone",
			"slds-file-selector__dropzone--integrated",
		);
		fileSelectorDiv.appendChild(dropzoneDiv);
		const dropzoneBodySpan = document.createElement("span");
		dropzoneBodySpan.classList.add(
			"slds-file-selector__body",
			"slds-file-selector__body--integrated",
		);
		dropzoneDiv.appendChild(dropzoneBodySpan);
		const lightningIcon = document.createElement("lightning-icon");
		lightningIcon.classList.add(
			"slds-icon-utility-upload",
			"slds-file-selector__body-icon",
			"slds-icon",
			"slds-icon-text-default",
			"slds-button__icon",
			"slds-icon_container",
			"forceIcon",
		);
		lightningIcon.setAttribute("icon-name", "utility:upload");
		lightningIcon.dataset.auraClass = "forceIcon";
		dropzoneBodySpan.appendChild(lightningIcon);
		const iconSpan = document.createElement("span");
		iconSpan.style.setProperty(
			"--sds-c-icon-color-background",
			"var(--slds-c-icon-color-background, transparent)",
		);
		iconSpan.setAttribute("part", "boundary");
		lightningIcon.appendChild(iconSpan);
		const primitiveIcon = document.createElement(
			"lightning-primitive-icon",
		);
		primitiveIcon.setAttribute("exportparts", "icon");
		primitiveIcon.setAttribute("size", "medium");
		primitiveIcon.setAttribute("variant", "inverse");
		iconSpan.appendChild(primitiveIcon);
		const svg = document.createElement("svg");
		svg.setAttribute("focusable", "false");
		svg.setAttribute("aria-hidden", "true");
		svg.setAttribute("viewBox", "0 0 520 520");
		svg.setAttribute("part", "icon");
		svg.classList.add("slds-icon");
		primitiveIcon.appendChild(svg);
		const g = document.createElement("g");
		svg.appendChild(g);
		const path = document.createElement("path");
		path.setAttribute(
			"d",
			"M485 310h-30c-8 0-15 8-15 15v100c0 8-7 15-15 15H95c-8 0-15-7-15-15V325c0-7-7-15-15-15H35c-8 0-15 8-15 15v135a40 40 0 0040 40h400a40 40 0 0040-40V325c0-7-7-15-15-15zM270 24c-6-6-15-6-21 0L114 159c-6 6-6 15 0 21l21 21c6 6 15 6 21 0l56-56c6-6 18-2 18 7v212c0 8 6 15 14 15h30c8 0 16-8 16-15V153c0-9 10-13 17-7l56 56c6 6 15 6 21 0l21-21c6-6 6-15 0-21z",
		);
		g.appendChild(path);
		const dropFilesSpan = document.createElement("span");
		dropFilesSpan.classList.add(
			"slds-file-selector__text",
			"slds-file-selector__text--integrated",
			"slds-text-heading--medium",
			"slds-text-align--center",
		);
		dropFilesSpan.textContent = `${msg_drop} ${
			singleFile ? msg_file : msg_files
		}`;
		dropzoneBodySpan.appendChild(dropFilesSpan);
	}
	const dragOverDiv = document.createElement("div");
	dragOverDiv.classList.add("drag-over-body");
	cardBodyDiv.appendChild(dragOverDiv);
	const lightningInput = document.createElement("lightning-input");
	lightningInput.classList.add("slds-form-element", "lightningInput");
	dragOverDiv.appendChild(lightningInput);
	const primitiveInputFile = document.createElement(
		"lightning-primitive-input-file",
	);
	primitiveInputFile.setAttribute("exportparts", "button");
	lightningInput.appendChild(primitiveInputFile);
	const formLabelSpan = document.createElement("span");
	formLabelSpan.classList.add(
		"slds-form-element__label",
		"slds-assistive-text",
	);
	formLabelSpan.textContent = uploadAssistive;
	primitiveInputFile.appendChild(formLabelSpan);
	const controlDiv = document.createElement("div");
	controlDiv.classList.add("slds-form-element__control");
	primitiveInputFile.appendChild(controlDiv);
	const fileSelectorImagesDiv = document.createElement("div");
	fileSelectorImagesDiv.classList.add(
		"slds-file-selector",
		"slds-file-selector--images",
		"slds-file-selector_images",
	);
	fileSelectorImagesDiv.setAttribute("part", "file-selector");
	controlDiv.appendChild(fileSelectorImagesDiv);
	const fileDroppableZone = document.createElement(
		"lightning-primitive-file-droppable-zone",
	);
	fileDroppableZone.classList.add("slds-file-selector__dropzone");
	fileSelectorImagesDiv.appendChild(fileDroppableZone);
	const slot = document.createElement("slot");
	fileDroppableZone.appendChild(slot);
	const inputContainer = document.createElement("input");
	inputContainer.id = inputElementId;
	inputContainer.classList.add(
		"slds-file-selector__input",
		"slds-assistive-text",
	);
	inputContainer.setAttribute("accept", acceptedType);
	inputContainer.setAttribute("type", "file");
	inputContainer.setAttribute("part", "input");
	inputContainer.setAttribute("multiple", "");
	inputContainer.setAttribute("name", "fileInput");
	inputContainer.setAttribute("aria-label", uploadAssistive);
	slot.appendChild(inputContainer);
	const fileSelectorLabel = document.createElement("label");
	fileSelectorLabel.classList.add("slds-file-selector__body");
	fileSelectorLabel.setAttribute("for", inputElementId);
	slot.appendChild(fileSelectorLabel);
	const fileSelectorButtonSpan = document.createElement("span");
	fileSelectorButtonSpan.classList.add(
		"slds-file-selector__button",
		"slds-button",
		"slds-button_neutral",
	);
	fileSelectorButtonSpan.setAttribute("part", "button");
	fileSelectorLabel.appendChild(fileSelectorButtonSpan);
	const buttonIcon = document.createElement("lightning-primitive-icon");
	buttonIcon.setAttribute("variant", "bare");
	fileSelectorButtonSpan.appendChild(buttonIcon);
	fileSelectorButtonSpan.append(
		`${msg_upload} ${singleFile ? msg_file : msg_files}`,
	);
	required && fileSelectorButtonSpan.appendChild(await generateRequired());
	const buttonSvg = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"svg",
	);
	buttonSvg.classList.add("slds-button__icon", "slds-button__icon_left");
	buttonSvg.setAttribute("focusable", "false");
	buttonSvg.dataset.key = "upload";
	buttonSvg.setAttribute("aria-hidden", "true");
	buttonSvg.setAttribute("viewBox", "0 0 520 520");
	buttonSvg.setAttribute("part", "icon");
	buttonIcon.appendChild(buttonSvg);
	const buttonG = document.createElementNS("http://www.w3.org/2000/svg", "g");
	buttonSvg.appendChild(buttonG);
	const buttonPath = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"path",
	);
	buttonPath.setAttribute(
		"d",
		"M485 310h-30c-8 0-15 8-15 15v100c0 8-7 15-15 15H95c-8 0-15-7-15-15V325c0-7-7-15-15-15H35c-8 0-15 8-15 15v135a40 40 0 0040 40h400a40 40 0 0040-40V325c0-7-7-15-15-15zM270 24c-6-6-15-6-21 0L114 159c-6 6-6 15 0 21l21 21c6 6 15 6 21 0l56-56c6-6 18-2 18 7v212c0 8 6 15 14 15h30c8 0 16-8 16-15V153c0-9 10-13 17-7l56 56c6 6 15 6 21 0l21-21c6-6 6-15 0-21z",
	);
	buttonG.appendChild(buttonPath);
	if (allowDrop) {
		const orDropFilesSpan = document.createElement("span");
		orDropFilesSpan.classList.add(
			"slds-file-selector__text",
			"slds-medium-show",
		);
		orDropFilesSpan.textContent = `${msg_or_drop} ${
			singleFile ? msg_file : msg_files
		}`;
		fileSelectorLabel.appendChild(orDropFilesSpan);
	}
	return { fileInputWrapper, inputContainer };
}

/**
 * Generates a checkbox input element with an associated label.
 *
 * @param {string} id - The unique identifier for the checkbox.
 * @param {string} label - The text to display next to the checkbox.
 * @param {boolean} [checked=false] - Whether the checkbox should be initially checked.
 * @return {Promise<HTMLLabelElement>} The label element containing the checkbox input and its text.
 */
export async function generateCheckboxWithLabel(id, label, checked = false) {
	const msg_label = await getTranslations(label);
	const checkboxLabel = document.createElement("label");
	checkboxLabel.for = id;
	const checkbox = document.createElement("input");
	checkbox.type = "checkbox";
	checkbox.id = id;
	checkbox.name = msg_label;
	checkbox.checked = checked;
	checkboxLabel.appendChild(checkbox);
	const checkboxSpan = document.createElement("span");
	checkboxSpan.style.marginLeft = "0.5rem";
	checkboxSpan.textContent = msg_label;
	checkboxLabel.append(checkboxSpan);
	return checkboxLabel;
}

/**
 * Generates a modal dialog for updating a Tab
 *
 * @param {string} label - The title of the modal tab.
 * @param {string} url - A partial URL for the target org.
 * @param {string} org - The Org to which the Tab points to.
 * @return {Promise<Object>} An object containing key elements of the modal:
 * - modalParent: The main modal container element.
 * - saveButton: The save button element for user actions.
 * - closeButton: The close button element for closing the modal.
 * - labelContainer: The container element for the label input field.
 * - urlContainer: The container element for the url input field.
 * - orgContainer: The container element for the org input field.
 */
export async function generateUpdateTabModal(label, url, org) {
	const [
		{ modalParent, article, saveButton, closeButton },
		{ section, divParent },
		{ inputParent: labelParent, inputContainer: labelContainer },
		{ inputParent: urlParent, inputContainer: urlContainer },
		{ inputParent: orgParent, inputContainer: orgContainer },
	] = await Promise.all([
		generateSldsModal({
			modalTitle: label,
		}),
		generateSection("tab_information"),
		generateInput(
			{
				label: "tab_label",
				type: "text",
				required: true,
				placeholder: label ?? "users",
				style: "width: 100%",
				value: label,
				title: "table_row_label",
			},
			{
				translatePlaceholder: label == null,
			},
		),
		generateInput(
			{
				label: "tab_url",
				type: "text",
				required: true,
				placeholder: url ?? "ManageUsers/home",
				style: "width: 100%",
				value: url,
				title: "table_row_url",
			},
			{
				translatePlaceholder: false,
			},
		),
		generateInput(
			{
				label: "tab_org",
				type: "text",
				required: false,
				placeholder: org ?? "mycustomorg",
				style: "width: 100%",
				value: org,
				title: "table_row_org_name",
			},
			{
				translatePlaceholder: org == null,
			},
		),
	]);
	divParent.style.width = "100%";
	divParent.style.display = "flex";
	divParent.style.alignItems = "center";
	article.appendChild(section);
	divParent.appendChild(labelParent);
	divParent.appendChild(urlParent);
	divParent.appendChild(orgParent);
	return {
		modalParent,
		saveButton,
		closeButton,
		labelContainer,
		urlContainer,
		orgContainer,
	};
}

/**
 * Generates an i icon which includes information and a possibly a link to the resource
 * @param {Object} [param0={}] an object with the following keys
 * @param {null} [param0.text=null] the text to be inserted in the popup
 * @param {null} [param0.link=null] the valid URL to the resource to give deeper insights
 * @param {boolean} [param0.showTop=false] whether to show the popup at the top
 * @param {boolean} [param0.showBottom=false] whether to show the popup at the bottom
 * @param {boolean} [param0.showRight=false] whether to show the popup at the right
 * @param {boolean} [param0.showLeft=false] whether to show the popup at the left
 * @return {Object} used by the `help.js` class
 */
export function generateHelpWith_i_popup({
	text = null,
	link = null,
	showTop = false,
	showBottom = false,
	showRight = false,
	showLeft = false,
} = {}) {
	const wasCalledWithParams = text != null || link != null;
	const root = document.createElement("div");
	root.classList.add("help-icon");
	const anchor = document.createElement("a");
	root.append(anchor);
	anchor.classList.add("button");
	anchor.setAttribute("aria-describedby", "tooltip");
	const isLinkAvailable = link != null && link !== "";
	if (wasCalledWithParams && isLinkAvailable) anchor.href = link;
	const svgNS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(svgNS, "svg");
	anchor.append(svg);
	svg.setAttribute("focusable", "false");
	svg.setAttribute("aria-hidden", "true");
	svg.setAttribute("viewBox", "0 0 520 520");
	svg.setAttribute("class", "slds-button__icon");
	const g = document.createElementNS(svgNS, "g");
	svg.appendChild(g);
	const path = document.createElementNS(svgNS, "path");
	g.appendChild(path);
	path.setAttribute(
		"d",
		"M260 20a240 240 0 100 480 240 240 0 100-480zm0 121c17 0 30 13 30 30s-13 30-30 30-30-13-30-30 13-30 30-30zm50 210c0 5-4 9-10 9h-80c-5 0-10-3-10-9v-20c0-5 4-11 10-11 5 0 10-3 10-9v-40c0-5-4-11-10-11-5 0-10-3-10-9v-20c0-5 4-11 10-11h60c5 0 10 5 10 11v80c0 5 4 9 10 9 5 0 10 5 10 11z",
	);
	const assistive = document.createElement("span");
	anchor.append(assistive);
	assistive.classList.add("assistive");
	assistive.hidden = true;
	const tooltip = document.createElement("div");
	root.append(tooltip);
	tooltip.classList.add("tooltip");
	tooltip.setAttribute("role", "tooltip");
	let slot;
	const linkTip = document.createElement("div");
	linkTip.classList.add("link-tip");
	if (wasCalledWithParams) {
		tooltip.dataset.showTop =
			showTop || (!showTop && !showBottom && !showRight && !showLeft);
		tooltip.dataset.showBottom = showBottom;
		tooltip.dataset.showRight = showRight;
		tooltip.dataset.showLeft = showLeft;
		slot = document.createElement("span");
		slot.textContent = text;
		slot.classList.add("slot");
		if (!isLinkAvailable) {
			linkTip.classList.add(HIDDEN_CLASS);
		}
		// add help.css
		injectStyle(`${EXTENSION_NAME}-helpcss`, {
			link: BROWSER.runtime.getURL("/components/help/help.css"),
		});
	} else {
		slot = document.createElement("slot");
		slot.name = "text";
		slot.textContent = "Nothing to see here...";
		slot.classList.add("slot");
	}
	tooltip.append(slot);
	tooltip.append(linkTip);
	void (async () => {
		const [help_assistive, help_link] = await getTranslations([
			"help",
			"help_tip_click_link",
		]);
		assistive.textContent = help_assistive;
		linkTip.textContent = help_link;
	})();
	return {
		root,
		anchor,
		tooltip,
		linkTip,
		slot,
	};
}

/**
 * Creates a table header cell (th)
 * @param {string} label - The visible label text
 * @param {string} ariaLabel - The aria-label for accessibility
 * @param {string[]} classList - Additional CSS classes
 * @param {{}} [info={}] - an object used to generate an info button with a popup
 * @return {HTMLTableCellElement} The created th element
 */
function createTableHeader(
	label = "",
	ariaLabel = "",
	classList = [],
	info = {},
) {
	const th = document.createElement("th");
	th.scope = "col";
	th.classList.add(...classList);
	th.setAttribute("aria-label", ariaLabel || label);
	const div = document.createElement("div");
	th.append(div);
	div.textContent = label;
	if (Object.keys(info).length > 0) {
		th.style.overflow = "visible";
		div.style.display = "flex";
		div.style.alignItems = "center";
		div.style.justifyContent = "space-around";
		div.append(generateHelpWith_i_popup(info).root);
	}
	return th;
}

/**
 * Creates a complete table with headers
 * @param {Array<{label: string, ariaLabel: string, classList?: string[]}>} headers - Array of header configurations
 * @return {Object{HTMLTableElement, HTMLTbodyElement}} The created table element and its empty tbody
 */
function createTable(headers = []) {
	const table = document.createElement("table");
	table.id = "sortable-table"; // for drag handler to find it
	table.classList.add(
		"forceRecordLayout",
		"uiVirtualDataGrid--default",
		"uiVirtualDataGrid",
	);
	table.style.border =
		"var(--lwc-borderWidthThin,1px) solid var(--lwc-colorBorderSeparatorAlt,rgb(201, 201, 201))";
	table.style.borderRadius = "var(--lwc-borderRadiusMedium,0.25rem)";
	const thead = document.createElement("thead");
	thead.style.position = "sticky";
	thead.style.top = 0;
	table.appendChild(thead);
	const tr = document.createElement("tr");
	thead.appendChild(tr);
	for (const header of headers) {
		tr.appendChild(
			createTableHeader(
				header.label,
				header.ariaLabel,
				header.classList,
				header.info,
			),
		);
	}
	const tbody = document.createElement("tbody");
	table.appendChild(tbody);
	return { table, tbody };
}

/**
 * Creates a checkbox cell for a table row
 * @param {number} [tabIndex=0] The index of the checkbox (for later retrieval)
 * @param {boolean} [checked=false] if the checkbox should be checked by default
 * @param {string} [ariaLabel=""] The assistive label for the checkbox
 * @return {HTMLTableCellElement} The created td element with checkbox
 */
function createCheckboxCell(tabIndex = 0, checked = false, ariaLabel = "") {
	const td = document.createElement("td");
	td.classList.add("visualEditorSelectableTable", "containsSelectionCell");
	const label = document.createElement("label");
	td.appendChild(label);
	label.classList.add("visualEditorTableActionCell");
	const checkbox = document.createElement("input");
	label.appendChild(checkbox);
	checkbox.type = "checkbox";
	checkbox.name = "assignmentTableCheckbox";
	checkbox.checked = checked;
	checkbox.dataset.tabIndex = tabIndex;
	checkbox.setAttribute("aria-label", ariaLabel);
	return { td, checkbox };
}

/**
 * Creates a text cell for a table row
 * @param {string} text - The text content
 * @param {string} title - The title attribute (optional)
 * @return {HTMLTableCellElement} The created td element
 */
function createTextCell(text = "", title = "") {
	const td = document.createElement("td");
	const span = document.createElement("span");
	td.appendChild(span);
	span.classList.add("uiOutputText");
	span.style.display = "inline-block";
	span.textContent = text;
	if (title) {
		span.title = title;
	}
	return td;
}

/**
 * Creates a complete table row
 * @param {Object} [tab={}] object with the following keys
 * @param {string} [tab.label=null] The Tab Label
 * @param {string} [tab.url=null] The Tab Url
 * @param {string|undefined} [tab.org=null] The Tab Org (for org-specific Tabs)
 * @param {number} [index=0] the index of the current row
 * @param {string} [checkboxPrefix=""] The translated prefix used in checkbox aria-label
 * @return {HTMLTableRowElement} The created tr element
 */
function createTableRow(
	{ label = null, url = null, org = null } = {},
	index = 0,
	checkboxPrefix = "",
) {
	const tr = document.createElement("tr");
	const rowLabel = label ?? url ?? `${index + 1}`;
	const { td, checkbox } = createCheckboxCell(
		index,
		true,
		`${checkboxPrefix}: ${rowLabel}`,
	);
	tr.appendChild(td);
	tr.appendChild(createTextCell(label));
	tr.appendChild(createTextCell(url));
	tr.appendChild(createTextCell(org));
	return { tr, checkbox };
}

/**
 * Creates a Table with checkboxes to select the elements
 * @param {any[]} [tabs=[]] The Tabs to show in the Table
 * @param {Object{label,ariaLabel,classList[]}[]} [headers=[]] What should be displayed inside the each `th`
 * @param {() => void} [changeListener=() => {}] change listener to all checkboxes to update button states
 * @param {Array<{ fileName: string; tabs: any[] }> | null} [tabGroups=null] Optional source-file groups.
 * @return {Promise<Object{checkboxes:HTMLInputElement[],table:HTMLTableElement}>}
 * all checkboxes created and the table generated
 */
async function generateTableWithCheckboxes(
	tabs = [],
	headers = [],
	changeListener = () => {},
	tabGroups = null,
) {
	const msg_tabLabel = await getTranslations("tab_label");
	const res = {
		checkboxes: [],
	};
	const { table, tbody } = createTable(headers);
	let tabIndex = 0;
	const groups = tabGroups ?? [{ fileName: "", tabs }];
	for (const group of groups) {
		if (tabGroups != null) {
			const sourceRow = document.createElement("tr");
			sourceRow.classList.add("salesforce-import-source-row");
			const sourceCell = document.createElement("td");
			sourceCell.colSpan = headers.length;
			sourceCell.textContent = group.fileName;
			sourceRow.appendChild(sourceCell);
			tbody.appendChild(sourceRow);
		}
		for (const tab of group.tabs) {
			const { tr, checkbox } = createTableRow(
				tab,
				tabIndex,
				msg_tabLabel,
			);
			tabIndex += 1;
			tr.addEventListener("click", (e) => {
				if (
					e.target.tagName !== "INPUT" ||
					e.target.type !== "checkbox"
				) {
					checkbox.checked = !checkbox.checked;
					changeListener();
				}
			});
			checkbox.addEventListener("click", changeListener);
			tbody.appendChild(tr);
			res.checkboxes.push(checkbox);
		}
	}
	return Object.assign(res, { table });
}

/**
 * Helper function to create and append a modal content container (divParent).
 * Applies standard SLDS styling for modal content areas.
 *
 * @param {HTMLElement} article - The modal article element
 * @return {HTMLElement} The created and appended container element
 */
function createModalContentContainer(article) {
	const divParent = document.createElement("div");
	article.appendChild(divParent);
	divParent.classList.add(
		"forceBaseListView",
		"visualEditorModal",
		"flexipageEditorActivateContent",
		"flexipageEditorActivateRecordPage",
		"slds-p-top--none",
	);
	divParent.style.padding =
		"var(--lwc-spacingLarge,1.5rem) var(--lwc-spacingXLarge,2rem)";
	return divParent;
}

/**
 * Helper function to create a styled table cell (td).
 *
 * @param {string} text - The cell content text
 * @param {Object} options - Configuration options
 * @param {boolean} [options.wordBreak=false] - Whether to apply word-break styling
 * @return {HTMLTableCellElement} The created td element
 */
function createTableCell({
	value = "",
	placeholder = "",
	className = "",
	wordBreak = false,
} = {}) {
	const td = document.createElement("td");
	td.style.padding = "0.75rem";
	td.classList.add("slds-cell-wrap");
	const input = document.createElement("input");
	input.type = "text";
	input.className = className;
	input.value = value ?? "";
	input.placeholder = placeholder;
	input.setAttribute("aria-label", placeholder);
	input.style.width = "100%";
	input.style.padding = "0.25rem";
	if (wordBreak) {
		input.style.wordBreak = "break-all";
	}
	td.appendChild(input);
	return { td, input };
}

/**
 * Generates a modal with the given Tabs. Each row can be selected using a checkbox
 * @param {Tab[]} [tabs=[]] - the Tab array that needs to be shown in the modal
 * @param {Object} [param1={}] an object with the following keys
 * @param {string} [param1.title="export_tabs"] the title so that the modal can be recognized
 * @param {string} [param1.saveButtonLabel="export"] the label used for the submit button
 * @param {string} [param1.explainer="select_tabs_export"] a brief explanation of what the modal is supposed to do
 * @param {Array<{ fileName: string; tabs: Tab[] }> | null} [param1.tabGroups=null] Source-file groups to display.
 * @param {string | null} [param1.backButtonLabel=null] Label for the bottom-left back button.
 * @return {Promise<Object>} with these keys
 *  - modalParent: containing the element to append to show the modal,
 *  - saveButton: the submit button on which to add related submit logic,
 *  - closeButton: the cancel button which removes the modal,
 *  - getSelectedTabs: function to retrieve all currently selected Tabs,
 */
export async function generateSldsModalWithTabList(
	tabs = [],
	{
		title = "export_tabs",
		saveButtonLabel = "export",
		explainer = "select_tabs_export",
		tabGroups = null,
		backButtonLabel = null,
	} = {},
) {
	const selectionState = {
		checkboxes: null,
		tabCounter: null,
		selectAllButton: null,
		unselectAllButton: null,
		saveButton: null,
	};
	const updateSelectAllButtonText = () =>
		updateSelectAllButtonTextState(selectionState);
	const [
		[select_all, unselect_all],
		{
			modalParent,
			article,
			saveButton,
			closeButton,
			cancelButton,
			buttonContainer,
		},
		{ checkboxes, table: tabsListTable },
	] = await Promise.all([
		getTranslations(["select_all", "unselect_all"]),
		generateSldsModal({
			modalTitle: await getTranslations(title),
			saveButtonLabel: await getTranslations(saveButtonLabel),
			...(backButtonLabel == null
				? {}
				: { cancelButtonLabel: backButtonLabel }),
			explainer,
		}),
		generateTableWithCheckboxes(
			tabs,
			(
				await getTranslations(["", "tab_label", "tab_url", "tab_org"])
			).map((label) => ({ label })),
			updateSelectAllButtonText,
			tabGroups,
		),
	]);
	// counter for how many Tabs are selected
	const tabConterOpen = document.createElement("span");
	tabConterOpen.innerHTML = "&nbsp;(";
	saveButton.appendChild(tabConterOpen);
	const tabCounter = document.createElement("span");
	tabCounter.textContent = tabs.length;
	saveButton.appendChild(tabCounter);
	const tabCounterClose = document.createElement("span");
	tabCounterClose.textContent = ")";
	saveButton.appendChild(tabCounterClose);
	const selectAllButton = document.createElement("button");
	const unselectAllButton = document.createElement("button");
	selectionState.checkboxes = checkboxes;
	selectionState.tabCounter = tabCounter;
	selectionState.selectAllButton = selectAllButton;
	selectionState.unselectAllButton = unselectAllButton;
	selectionState.saveButton = saveButton;
	// Add Tabs list container
	const divParent = createModalContentContainer(article);
	divParent.appendChild(tabsListTable);
	// Create select/unselect all button container
	// Create Select All button
	selectAllButton.setAttribute("disabled", true);
	selectAllButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
	);
	selectAllButton.textContent = select_all;
	buttonContainer.prepend(selectAllButton);
	// Create Unselect All button
	unselectAllButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
	);
	unselectAllButton.textContent = unselect_all;
	buttonContainer.prepend(unselectAllButton);
	selectAllButton.addEventListener("click", () => {
		for (const checkbox of checkboxes) {
			checkbox.checked = true;
		}
		updateSelectAllButtonText();
	});
	unselectAllButton.addEventListener("click", () => {
		for (const checkbox of checkboxes) {
			checkbox.checked = false;
		}
		updateSelectAllButtonText();
	});
	return {
		modalParent,
		saveButton,
		closeButton,
		cancelButton,
		getSelectedTabs: () =>
			getSelectedTabsFromModalSelection({
				tabs,
				checkboxes,
				selectAllButton,
			}),
	};
}

/**
 * Creates a drag handle SVG icon for reordering rows
 * @param {boolean} [draggable=false] - whether the handle should be set as draggable or not
 * @return {SVGSVGElement} The drag handle SVG element
 */
function createDragHandle(draggable = false) {
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("viewBox", "0 0 24 24");
	svg.setAttribute("width", "20");
	svg.setAttribute("height", "20");
	svg.setAttribute("fill", "currentColor");
	svg.setAttribute("focusable", "false");
	svg.setAttribute("aria-hidden", "true");
	svg.dataset.draggable = draggable;
	// Six dots on two columns
	const rect1 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect1.setAttribute("x", "6");
	rect1.setAttribute("y", "4");
	rect1.setAttribute("width", "2");
	rect1.setAttribute("height", "2");
	svg.appendChild(rect1);
	const rect2 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect2.setAttribute("x", "6");
	rect2.setAttribute("y", "11");
	rect2.setAttribute("width", "2");
	rect2.setAttribute("height", "2");
	svg.appendChild(rect2);
	const rect3 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect3.setAttribute("x", "6");
	rect3.setAttribute("y", "18");
	rect3.setAttribute("width", "2");
	rect3.setAttribute("height", "2");
	svg.appendChild(rect3);
	const rect4 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect4.setAttribute("x", "16");
	rect4.setAttribute("y", "4");
	rect4.setAttribute("width", "2");
	rect4.setAttribute("height", "2");
	svg.appendChild(rect4);
	const rect5 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect5.setAttribute("x", "16");
	rect5.setAttribute("y", "11");
	rect5.setAttribute("width", "2");
	rect5.setAttribute("height", "2");
	svg.appendChild(rect5);
	const rect6 = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"rect",
	);
	rect6.setAttribute("x", "16");
	rect6.setAttribute("y", "18");
	rect6.setAttribute("width", "2");
	rect6.setAttribute("height", "2");
	svg.appendChild(rect6);
	return svg;
}

/**
 * Helper function to create a styled button with SLDS classes.
 *
 * @param {string} text - The button text
 * @param {Object} options - Configuration options
 * @param {string} [options.variant="neutral"] - Button variant: "neutral" or "destructive"
 * @param {string} [options.action] - The data-action attribute value
 * @param {number} [options.tabIndex] - The data-tabIndex attribute value
 * @return {HTMLButtonElement} The created button element
 */
function createStyledButton(
	text,
	{ variant = "neutral", action, tabIndex } = {},
) {
	const btn = document.createElement("a");
	btn.classList.add(
		"slds-button",
		`slds-button_${variant}`,
		"slds-button_small",
		"awsf-td-button",
	);
	btn.textContent = text;
	btn.style.marginLeft = "0";
	btn.style.width = "100%";
	btn.style.justifyContent = "flex-start";
	btn.style.paddingLeft = "0.75rem";
	btn.style.borderRadius = "0";
	btn.style.border = "none";
	btn.style.textAlign = "left";
	if (action != null) {
		btn.dataset.action = action;
	}
	if (tabIndex != null) {
		btn.dataset.tabIndex = tabIndex;
	}
	return btn;
}

/**
 * Creates a table row with editable inputs for label, URL, and org.
 * Used by generateManageTabsModal for creating editable tab rows.
 *
 * @param {Object} [tab={}] an Object with the following keys
 * @param {string} [tab.label=""] the label of the Tab
 * @param {string} [tab.url=""] the url of the Tab
 * @param {string|null} [tab.org=null] the org of the Tab
 * @param {Object} [config={}] an Object with the following keys
 * @param {number} [config.index=0] The row index for data-row-index
 * @param {boolean} [config.pinned=false] whether the Tab is pinned
 * @param {boolean} [config.draggable=false] whether the tr is draggable
 * @param {boolean} [config.disabled=true] whether the tr elements should be disabled
 * @param {boolean} [config.isThisOrgTab=true] whether the tr contains a Tab related to this Org
 * @return {Promise<HTMLTableRowElement>} The created tr element
 */
export async function createManageTabRow(
	{ label = "", url = "", org = null } = {},
	{ index = 0, pinned = false, disabled = true, isThisOrgTab = true } = {},
) {
	const [
		tab_label,
		tab_url,
		tab_org,
		msg_actions,
		act_open,
		cxm_pin_tab,
		cxm_unpin_tab,
		act_delete,
	] = await getTranslations([
		"tab_label",
		"tab_url",
		"tab_org",
		"actions",
		"act_open",
		"cxm_pin_tab",
		"cxm_unpin_tab",
		"act_delete",
	]);
	const draggable = !disabled;
	const tr = document.createElement("tr");
	tr.dataset.rowIndex = index;
	tr.classList.add("slds-hint-parent", EXTENSION_NAME);
	if (!isThisOrgTab) {
		tr.classList.add(HIDDEN_CLASS);
	}
	tr.draggable = draggable;
	tr.dataset.draggable = draggable;
	tr.dataset.isThisOrgTab = isThisOrgTab;
	// Drag handle cell
	const dragCell = document.createElement("td");
	dragCell.style.padding = "0.75rem";
	dragCell.style.width = "30px";
	dragCell.style.textAlign = "center";
	dragCell.style.cursor = "grab";
	dragCell.classList.add("slds-cell-wrap");
	dragCell.appendChild(createDragHandle(draggable));
	dragCell.dataset.draggable = draggable;
	tr.appendChild(dragCell);
	// Label cell with input
	const { td: labelTd, input: labelInput } = createTableCell({
		value: label,
		placeholder: tab_label,
		className: "label",
	});
	tr.appendChild(labelTd);
	// URL cell with input
	const { td: urlTd, input: urlInput } = createTableCell({
		value: url,
		placeholder: tab_url,
		className: "url",
		wordBreak: true,
	});
	tr.appendChild(urlTd);
	// Org cell with input
	const { td: orgTd, input: orgInput } = createTableCell({
		value: org,
		placeholder: tab_org,
		className: "org",
	});
	tr.appendChild(orgTd);
	// Actions cell with dropdown
	const actionsCell = document.createElement("td");
	tr.appendChild(actionsCell);
	actionsCell.style.padding = "0.75rem";
	actionsCell.classList.add("slds-cell-wrap", "slds-text-align_center");
	actionsCell.style.overflow = "visible";
	// Position the dropdown relative to button
	const buttonContainer = document.createElement("div");
	actionsCell.appendChild(buttonContainer);
	buttonContainer.style.position = "relative";
	buttonContainer.style.display = "inline-block";
	// Dropdown button
	const dropdownButton = document.createElement("button");
	buttonContainer.appendChild(dropdownButton);
	dropdownButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
	);
	if (disabled) {
		dropdownButton.setAttribute("disabled", true);
	}
	dropdownButton.style.position = "relative";
	dropdownButton.style.color = "inherit";
	dropdownButton.textContent = `▼`; // downward arrow
	dropdownButton.title = msg_actions;
	dropdownButton.setAttribute("aria-label", msg_actions);
	dropdownButton.dataset.name = "dropdownButton";
	// Dropdown menu container
	const dropdownMenu = document.createElement("div");
	buttonContainer.appendChild(dropdownMenu);
	dropdownMenu.classList.add("actions-dropdown-menu", HIDDEN_CLASS);
	dropdownMenu.style.position = "absolute";
	dropdownMenu.style.top = "100%";
	dropdownMenu.style.right = "0";
	dropdownMenu.style.backgroundColor = "white";
	dropdownMenu.style.border = "1px solid #d3d3d3";
	dropdownMenu.style.borderRadius = "0.25rem";
	dropdownMenu.style.boxShadow = "0 2px 4px rgba(0,0,0,0.1)";
	dropdownMenu.style.zIndex = "1";
	dropdownMenu.style.minWidth = "120px";
	dropdownMenu.style.padding = "0.5rem 0";
	dropdownMenu.style.display = "flex";
	dropdownMenu.style.flexDirection = "column";
	// Open button
	const openBtn = createStyledButton(act_open, {
		action: "open",
		tabIndex: index,
	});
	if (url) {
		openBtn.href = Tab.expandURL(url, getCurrentHref());
	}
	dropdownMenu.appendChild(openBtn);
	// Pin/Unpin button (toggle - only show one at a time)
	const pinBtn = createStyledButton(cxm_pin_tab, {
		action: CXM_PIN_TAB,
		tabIndex: index,
	});
	pinBtn.classList.add("pin-btn");
	if (pinned) {
		dragCell.classList.add(PIN_TAB_CLASS);
		pinBtn.style.display = "none";
	}
	dropdownMenu.appendChild(pinBtn);
	const unpinBtn = createStyledButton(cxm_unpin_tab, {
		action: CXM_UNPIN_TAB,
		tabIndex: index,
	});
	unpinBtn.classList.add("unpin-btn");
	if (!pinned) {
		unpinBtn.style.display = "none";
	}
	dropdownMenu.appendChild(unpinBtn);
	// Delete button
	const deleteBtn = createStyledButton(act_delete, {
		action: CXM_REMOVE_TAB,
		tabIndex: index,
	});
	deleteBtn.classList.add("delete-btn");
	if (label === "" && url === "") {
		deleteBtn.setAttribute("disabled", true); // disabled for empty rows
	}
	dropdownMenu.appendChild(deleteBtn);
	// Dropdown toggle functionality
	dropdownButton.addEventListener("click", (e) => {
		e.preventDefault();
		dropdownMenu.classList.toggle(HIDDEN_CLASS);
	});
	return {
		tr,
		dropdownMenu,
		dropdownButton,
		logger: {
			label: labelInput,
			url: urlInput,
			org: orgInput,
			last_input: {
				label,
				url,
				org,
			},
		},
	};
}

/**
 * Generates a modal for managing saved tabs with editable fields and drag-to-reorder functionality.
 * Allows users to edit tabs, add new tabs, and manage pinning/unpinning directly from the modal.
 *
 * @param {Array<Tab>} tabs - Array of saved Tab objects
 * @param {Object} options - Configuration options
 * @param {string} [options.title="manage_tabs"] - i18n key for modal title
 * @param {string} [options.saveButtonLabel="save"] - i18n key for save button label
 * @param {string} [options.explainer="manage_tabs_explainer"] - i18n key for explainer text
 * @return {Promise<Object>} An object containing modalParent, closeButton, tbody (for event listeners), and loggers (for tracking inputs) + deleteAllTabsButton to remove the disabled attribute when needed
 */
export async function generateManageTabsModal(
	tabs = [],
	{
		title = "manage_tabs",
		saveButtonLabel = "save",
		explainer = "manage_tabs_explainer",
	} = {},
) {
	const [
		mod_title,
		mod_savBtn,
		help_drag_tabs,
		tab_label,
		help_tab_label,
		tab_url,
		help_tab_url,
		tab_org,
		help_tab_org,
		msg_actions,
		help_tab_actions,
		show_all_tabs,
		hide_other_org_tabs,
		delete_all,
	] = await getTranslations([
		title,
		saveButtonLabel,
		"help_drag_tabs",
		"tab_label",
		"help_tab_label",
		"tab_url",
		"help_tab_url",
		"tab_org",
		"help_tab_org",
		"actions",
		"help_tab_actions",
		"show_all_tabs",
		"hide_other_org_tabs",
		"delete_all",
	]);
	const { modalParent, article, closeButton, saveButton, buttonContainer } =
		await generateSldsModal({
			modalTitle: mod_title,
			saveButtonLabel: mod_savBtn,
			explainer,
		});
	// Create a table-like structure for tabs
	const divParent = createModalContentContainer(article);
	const wikiLinkTab = `${EXTENSION_GITHUB_LINK}/wiki/What-is-a-Tab`;
	// Table header with drag handle column
	const headers = [
		{
			label: "",
			info: {
				text: help_drag_tabs,
				link: "",
				showRight: true,
			},
		}, // drag handle column
		{
			label: tab_label,
			info: {
				text: help_tab_label,
				link: `${wikiLinkTab}#Label`,
				showBottom: true,
			},
		},
		{
			label: tab_url,
			info: {
				text: help_tab_url,
				link: `${wikiLinkTab}#Url`,
				showBottom: true,
			},
		},
		{
			label: tab_org,
			info: {
				text: help_tab_org,
				link: `${wikiLinkTab}#Org`,
				showBottom: true,
			},
		},
		{
			label: msg_actions,
			info: {
				text: help_tab_actions,
				link: "",
				showLeft: true,
			},
		},
	];
	const { table, tbody } = createTable(headers);
	divParent.appendChild(table);
	// add 2 new buttons to hide & show not-this-org Tabs
	// Create Show All button
	const showAllTabsButton = document.createElement("button");
	showAllTabsButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
		"show_all_tabs",
	);
	showAllTabsButton.textContent = show_all_tabs;
	buttonContainer.prepend(showAllTabsButton);
	// Create Unselect All button
	const hideOtherOrgTabsButton = document.createElement("button");
	hideOtherOrgTabsButton.setAttribute("disabled", true);
	hideOtherOrgTabsButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
		"hide_other_org_tabs",
	);
	hideOtherOrgTabsButton.textContent = hide_other_org_tabs;
	buttonContainer.prepend(hideOtherOrgTabsButton);
	showAllTabsButton.addEventListener("click", () => {
		for (const otherOrgTr of tbody.querySelectorAll(
			"tr[data-is-this-org-tab=false]",
		)) {
			otherOrgTr.classList.remove(HIDDEN_CLASS);
		}
		showAllTabsButton.setAttribute("disabled", true);
		hideOtherOrgTabsButton.removeAttribute("disabled");
		updateModalBodyOverflow(article);
	});
	hideOtherOrgTabsButton.addEventListener("click", () => {
		for (const otherOrgTr of tbody.querySelectorAll(
			"tr[data-is-this-org-tab=false]",
		)) {
			otherOrgTr.classList.add(HIDDEN_CLASS);
		}
		hideOtherOrgTabsButton.setAttribute("disabled", true);
		showAllTabsButton.removeAttribute("disabled");
		updateModalBodyOverflow(article);
	});
	// Create Delete All button
	const deleteAllTabsButton = document.createElement("button");
	// we should never set disabled=false due to chrome making the button disabled anyways
	if (tabs.length < 1) {
		deleteAllTabsButton.setAttribute("disabled", true);
	}
	deleteAllTabsButton.classList.add(
		"slds-button",
		"slds-button_neutral",
		"slds-button_small",
	);
	deleteAllTabsButton.textContent = delete_all;
	buttonContainer.prepend(deleteAllTabsButton);
	const loggers = []; // track input changes
	// Create rows for all existing tabs
	const allDropMenus = [];
	const allTrs = [];
	const pinnedNumber = tabs[TabContainer.keyPinnedTabsNo];
	let notThisOrgTabs = 0;
	const rows = await Promise.all(
		Object.keys(tabs).map(async (i) => {
			const tab = tabs[i];
			const isThisOrgTab =
				tab.org == null ||
				tab.org === Tab.extractOrgName(getCurrentHref());
			if (!isThisOrgTab) {
				notThisOrgTabs++;
			}
			const { tr, dropdownMenu, dropdownButton, logger } =
				await createManageTabRow(tab, {
					index: i,
					pinned: i < pinnedNumber,
					disabled: false,
					isThisOrgTab,
				});
			return { tr, dropdownMenu, dropdownButton, logger };
		}),
	);
	for (const { tr, dropdownMenu, dropdownButton, logger } of rows) {
		allTrs.push({ tr, button: dropdownButton });
		allDropMenus.push(dropdownMenu);
		loggers.push(logger);
		tbody.appendChild(tr);
	}
	// disable the showAllTabsButton if needed
	if (notThisOrgTabs <= 0) {
		showAllTabsButton.setAttribute("disabled", true);
	}
	// Add empty row for new tabs
	const {
		tr: emptyRow,
		dropdownMenu: lastMenu,
		dropdownButton: lastButton,
		logger: lastLogger,
	} = await createManageTabRow(
		{},
		{
			index: tabs.length,
		},
	);
	allTrs.push({ tr: emptyRow, button: lastButton });
	allDropMenus.push(lastMenu);
	loggers.push(lastLogger);
	tbody.appendChild(emptyRow);
	return {
		modalParent,
		closeButton,
		tbody,
		saveButton,
		loggers,
		deleteAllTabsButton,
		trsAndButtons: allTrs,
		dropdownMenus: allDropMenus,
	};
}

/**
 * Creates a div with a review svg and a sponsor svg which can be used to redirect the user to the extension's review page or its sponsor one.
 * By default, the svgs are hidden.
 * @return {Object} An object containing root (to add to the DOM), reviewSvg, sponsorSvg, reviewLink, sponsorLink which can be used to add titles and alts
 */
export function generateReviewSponsorSvgs() {
	const reviewSponsorContainer = document.createElement("div");
	// review link
	const reviewLink = document.createElement("a");
	reviewLink.href = "#";
	reviewSponsorContainer.appendChild(reviewLink);
	reviewLink.dataset.i18n = "write_review+-+title+-+ariaLabel";
	const reviewSvg = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"svg",
	);
	reviewSvg.setAttribute("viewBox", "0 0 24 24");
	reviewSvg.setAttribute("fill", "none");
	reviewSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
	reviewSvg.id = "review";
	reviewSvg.classList.add(HIDDEN_CLASS);
	reviewSvg.dataset.i18n = "write_review+-+alt";
	for (const attrs of [
		{
			opacity: "0.5",
			d: "M22 10.5V12C22 16.714 22 19.0711 20.5355 20.5355C19.0711 22 16.714 22 12 22C7.28595 22 4.92893 22 3.46447 20.5355C2 19.0711 2 16.714 2 12C2 7.28595 2 4.92893 3.46447 3.46447C4.92893 2 7.28595 2 12 2H13.5",
			"stroke-width": "1.5",
			"stroke-linecap": "round",
		},
		{
			d: "M17.3009 2.80624L16.652 3.45506L10.6872 9.41993C10.2832 9.82394 10.0812 10.0259 9.90743 10.2487C9.70249 10.5114 9.52679 10.7957 9.38344 11.0965C9.26191 11.3515 9.17157 11.6225 8.99089 12.1646L8.41242 13.9L8.03811 15.0229C7.9492 15.2897 8.01862 15.5837 8.21744 15.7826C8.41626 15.9814 8.71035 16.0508 8.97709 15.9619L10.1 15.5876L11.8354 15.0091C12.3775 14.8284 12.6485 14.7381 12.9035 14.6166C13.2043 14.4732 13.4886 14.2975 13.7513 14.0926C13.9741 13.9188 14.1761 13.7168 14.5801 13.3128L20.5449 7.34795L21.1938 6.69914C22.2687 5.62415 22.2687 3.88124 21.1938 2.80624C20.1188 1.73125 18.3759 1.73125 17.3009 2.80624Z",
			"stroke-width": "1.5",
		},
		{
			opacity: "0.5",
			d: "M16.6522 3.45508C16.6522 3.45508 16.7333 4.83381 17.9499 6.05034C19.1664 7.26687 20.5451 7.34797 20.5451 7.34797M10.1002 15.5876L8.4126 13.9",
			"stroke-width": "1.5",
		},
	]) {
		const path = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"path",
		);
		for (const [key, value] of Object.entries(attrs)) {
			path.setAttribute(key, value);
		}
		reviewSvg.appendChild(path);
	}
	reviewLink.appendChild(reviewSvg);
	// sponsor link
	const sponsorLink = document.createElement("a");
	sponsorLink.href = "#";
	reviewSponsorContainer.appendChild(sponsorLink);
	sponsorLink.dataset.i18n = "send_tip+-+title+-+ariaLabel";
	const sponsorSvg = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"svg",
	);
	sponsorSvg.setAttribute("viewBox", "0 0 490 490");
	sponsorSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
	sponsorSvg.id = "sponsor";
	sponsorSvg.classList.add(HIDDEN_CLASS);
	sponsorSvg.dataset.i18n = "send_tip+-+alt";
	const sponsorPath = document.createElementNS(
		"http://www.w3.org/2000/svg",
		"path",
	);
	sponsorPath.setAttribute(
		"d",
		"M128.833,334.605c32.081,29.39,62.382,57.15,76.074,82.153L245.014,490l40.096-73.247c13.688-25.004,43.988-52.766,76.068-82.158c59.669-54.669,127.3-116.632,127.653-200.181c0.144-33.927-13.428-66.322-38.218-91.217C423.278,15.745,384.441,0,344.059,0c-38.281,0-73.14,13.846-99.055,36.422C219.087,13.846,184.224,0,145.939,0C66.112,0,1.168,60.211,1.168,134.221C1.518,217.967,69.157,279.933,128.833,334.605z M145.939,45.719c54.72,0,99.067,39.607,99.067,88.502c0-48.895,44.334-88.502,99.053-88.502c54.705,0,99.261,39.607,99.053,88.502C442.674,237.755,289.858,312.866,245.006,394.8C200.14,312.866,47.319,237.755,46.887,134.221C46.887,85.326,91.225,45.719,145.939,45.719z",
	);
	sponsorSvg.appendChild(sponsorPath);
	sponsorLink.appendChild(sponsorSvg);
	return {
		root: reviewSponsorContainer,
		reviewSvg,
		sponsorSvg,
		reviewLink,
		sponsorLink,
	};
}

/**
 * blueprint grid card with corner brackets and dashed dividers.
 * @return {Promise<{
 *   messageBox: HTMLDivElement, // the element to add to the document
 *   segments:   HTMLDivElement, // where to put the new textContent
 *   confirmBtn: HTMLButtonElement, // to continue the tutorial
 *   linkBtn: HTMLAnchorElement, // optional guide link for tutorial steps
 *   btnsParent: HTMLDivElement, // where the buttons are located
 * }>} as described
 */
async function generateMessageBox() {
	injectStyle("tut-v7-style", {
		link: BROWSER.runtime.getURL("/salesforce/css/tutorial.css"),
	});
	const messageBox = document.createElement("div");
	messageBox.classList.add("tut-v7");
	messageBox.style.position = "fixed";
	for (const pos of ["tl", "tr", "bl", "br"]) {
		const c = document.createElement("div");
		c.classList.add("tut-v7-corner", `tut-v7-corner-${pos}`);
		messageBox.appendChild(c);
	}
	const header = document.createElement("div");
	header.classList.add("tut-v7-header");
	const tag = document.createElement("div");
	tag.classList.add("tut-v7-tag");
	tag.textContent = "Tutorial";
	const dash = document.createElement("div");
	dash.classList.add("tut-v7-dash");
	header.append(tag, dash);
	const segments = document.createElement("div");
	segments.classList.add("tut-v7-segments");
	const actions = document.createElement("div");
	actions.classList.add("tut-v7-actions");
	const [confirmBtnText, closeBtnText] = await getTranslations([
		"confirm",
		"close",
	]);
	const confirmBtn = document.createElement("button");
	confirmBtn.classList.add("slds-button", "slds-button_brand");
	confirmBtn.textContent = confirmBtnText;
	actions.append(confirmBtn);
	const linkBtn = document.createElement("a");
	linkBtn.classList.add("slds-button", "slds-button_neutral", HIDDEN_CLASS);
	linkBtn.target = "_blank";
	linkBtn.rel = "noopener noreferrer";
	actions.append(linkBtn);
	const closeBtn = document.createElement("button");
	closeBtn.classList.add("slds-button", "slds-button_neutral");
	closeBtn.textContent = closeBtnText;
	actions.append(closeBtn);
	messageBox.append(header, segments, actions);
	return {
		messageBox,
		segments,
		confirmBtn,
		linkBtn,
		closeBtn,
		btnsParent: actions,
	};
}

/**
 * Generates the HTML elements required for the tutorial overlay system.
 * Creates an overlay that covers the entire page, a message box for displaying tutorial text,
 * and a highlight box for emphasizing specific elements on the page.
 *
 * @return {Promise<Object>} An object containing the generated HTML elements:
 * - {HTMLElement} overlay: A semi-transparent overlay covering the entire viewport
 * - {HTMLElement} messageBox: A positioned box for displaying tutorial messages and buttons
 * - {HTMLAnchorElement} linkBtn: A guide link shown by steps with a link configuration
 */
export async function generateTutorialElements() {
	const overlay = document.createElement("div");
	overlay.style.position = "fixed";
	overlay.style.top = "0";
	overlay.style.left = "0";
	overlay.style.width = "100%";
	overlay.style.height = "100%";
	overlay.style.backgroundColor = "rgba(0,0,0,0.5)";
	overlay.style.zIndex = "10000";
	overlay.style.pointerEvents = "none";
	// Spinner element
	const spinner = document.createElement("div");
	spinner.classList.add("slds-spinner_container", HIDDEN_CLASS); // Hidden by default
	spinner.style.position = "fixed";
	spinner.style.top = "0";
	spinner.style.left = "0";
	spinner.style.width = "100%";
	spinner.style.height = "100%";
	spinner.style.zIndex = "10002"; // Higher than messageBox
	const spinnerInner = document.createElement("div");
	spinnerInner.setAttribute("role", "status");
	spinnerInner.classList.add(
		"slds-spinner",
		"slds-spinner_medium",
		"slds-spinner_brand",
	);
	spinner.appendChild(spinnerInner);
	const assistiveText = document.createElement("span");
	assistiveText.classList.add("slds-assistive-text");
	assistiveText.textContent = "Loading...";
	spinnerInner.appendChild(assistiveText);
	const dotA = document.createElement("div");
	dotA.classList.add("slds-spinner__dot-a");
	spinnerInner.appendChild(dotA);
	const dotB = document.createElement("div");
	dotB.classList.add("slds-spinner__dot-b");
	spinnerInner.appendChild(dotB);
	return {
		overlay,
		spinner,
		...(await generateMessageBox()),
	};
}

/**
 * Shows a Salesforce-styled confirm prompt and resolves with the user's choice.
 *
 * @param {Object} options - Prompt configuration.
 * @param {string} options.title - Already translated modal title.
 * @param {string|string[]} options.body - Already translated modal body.
 * @param {string} options.confirmLabel - Already translated confirm button label.
 * @param {string} options.cancelLabel - Already translated cancel button label.
 * @param {string} options.closeLabel - Already translated close button label.
 * @param {unknown} [options.confirmValue=true] Value returned for confirm.
 * @param {unknown} [options.cancelValue=false] Value returned for cancel.
 * @param {unknown} [options.closeValue=false] Value returned for close.
 * @param {{ label: string; value: unknown }[]} [options.extraButtons=[]] Extra footer choices.
 * @return {Promise<unknown>} Prompt choice value.
 */
export function sldsConfirm({
	title,
	body,
	confirmLabel,
	cancelLabel,
	closeLabel,
	confirmValue = true,
	cancelValue = false,
	closeValue = false,
	extraButtons = [],
} = {}) {
	document.getElementById(MODAL_CONFIRM_ID)?.remove(); // remove itself
	if (Array.isArray(body)) body = body.join("\n");
	const {
		modalParent,
		saveButton,
		cancelButton,
		closeButton,
		buttonContainer,
	} = generateSldsPromptModal({
		modalTitle: title,
		bodyText: body,
		confirmButtonLabel: confirmLabel,
		cancelButtonLabel: cancelLabel,
		closeButtonLabel: closeLabel,
	});
	modalParent.id = MODAL_CONFIRM_ID;
	document.body.appendChild(modalParent);
	saveButton.focus();
	return new Promise((resolve) => {
		const isResolvedRef = { value: false };
		saveButton.addEventListener("click", (event) => {
			event.preventDefault();
			finishSldsConfirm(
				confirmValue,
				isResolvedRef,
				modalParent,
				resolve,
			);
		});
		cancelButton.addEventListener("click", (event) => {
			event.preventDefault();
			finishSldsConfirm(cancelValue, isResolvedRef, modalParent, resolve);
		});
		closeButton.addEventListener("click", () =>
			finishSldsConfirm(closeValue, isResolvedRef, modalParent, resolve),
		);
		for (const { label, value } of extraButtons) {
			const button = createSldsPromptChoiceButton({
				buttonContainer,
				label,
				beforeElement: saveButton,
			});
			button.addEventListener("click", (event) => {
				event.preventDefault();
				finishSldsConfirm(value, isResolvedRef, modalParent, resolve);
			});
		}
	});
}

/**
 * Creates generator helpers with optional dependency overrides.
 *
 * @param {Object} [overrides={}] Runtime overrides used by tests.
 * @return {Record<string, unknown>} Generator module API.
 */
export function createGeneratorModule(overrides = {}) {
	applyOverride(overrides.BROWSER, (value) => {
		BROWSER = value;
	});
	applyOverride(overrides.CXM_PIN_TAB, (value) => {
		CXM_PIN_TAB = value;
	});
	applyOverride(overrides.CXM_REMOVE_TAB, (value) => {
		CXM_REMOVE_TAB = value;
	});
	applyOverride(overrides.CXM_UNPIN_TAB, (value) => {
		CXM_UNPIN_TAB = value;
	});
	applyOverride(overrides.EXTENSION_GITHUB_LINK, (value) => {
		EXTENSION_GITHUB_LINK = value;
	});
	applyOverride(overrides.EXTENSION_LABEL, (value) => {
		EXTENSION_LABEL = value;
	});
	applyOverride(overrides.EXTENSION_NAME, (value) => {
		EXTENSION_NAME = value;
		updateGeneratorIds();
	});
	applyOverride(overrides.GENERIC_PINNED_TAB_STYLE_KEY, (value) => {
		GENERIC_PINNED_TAB_STYLE_KEY = value;
	});
	applyOverride(overrides.GENERIC_TAB_STYLE_KEY, (value) => {
		GENERIC_TAB_STYLE_KEY = value;
	});
	applyOverride(overrides.HIDDEN_CLASS, (value) => {
		HIDDEN_CLASS = value;
	});
	applyOverride(overrides.HTTPS, (value) => {
		HTTPS = value;
	});
	applyOverride(overrides.LIGHTNING_FORCE_COM, (value) => {
		LIGHTNING_FORCE_COM = value;
	});
	applyOverride(overrides.LINK_NEW_BROWSER, (value) => {
		LINK_NEW_BROWSER = value;
	});
	applyOverride(overrides.ORG_PINNED_TAB_STYLE_KEY, (value) => {
		ORG_PINNED_TAB_STYLE_KEY = value;
	});
	applyOverride(overrides.ORG_TAB_CLASS, (value) => {
		ORG_TAB_CLASS = value;
	});
	applyOverride(overrides.ORG_TAB_STYLE_KEY, (value) => {
		ORG_TAB_STYLE_KEY = value;
	});
	applyOverride(overrides.PIN_TAB_CLASS, (value) => {
		PIN_TAB_CLASS = value;
	});
	applyOverride(overrides.SETUP_LIGHTNING, (value) => {
		SETUP_LIGHTNING = value;
	});
	applyOverride(overrides.TAB_STYLE_BACKGROUND, (value) => {
		TAB_STYLE_BACKGROUND = value;
	});
	applyOverride(overrides.TAB_STYLE_BOLD, (value) => {
		TAB_STYLE_BOLD = value;
	});
	applyOverride(overrides.TAB_STYLE_BORDER, (value) => {
		TAB_STYLE_BORDER = value;
	});
	applyOverride(overrides.TAB_STYLE_COLOR, (value) => {
		TAB_STYLE_COLOR = value;
	});
	applyOverride(overrides.TAB_STYLE_HOVER, (value) => {
		TAB_STYLE_HOVER = value;
	});
	applyOverride(overrides.TAB_STYLE_ITALIC, (value) => {
		TAB_STYLE_ITALIC = value;
	});
	applyOverride(overrides.TAB_STYLE_SHADOW, (value) => {
		TAB_STYLE_SHADOW = value;
	});
	applyOverride(overrides.TAB_STYLE_TOP, (value) => {
		TAB_STYLE_TOP = value;
	});
	applyOverride(overrides.TAB_STYLE_UNDERLINE, (value) => {
		TAB_STYLE_UNDERLINE = value;
	});
	applyOverride(overrides.TOAST_ERROR, (value) => {
		TOAST_ERROR = value;
	});
	applyOverride(overrides.TOAST_SUCCESS, (value) => {
		TOAST_SUCCESS = value;
	});
	applyOverride(overrides.USE_LIGHTNING_NAVIGATION, (value) => {
		USE_LIGHTNING_NAVIGATION = value;
	});
	applyOverride(overrides.Tab, (value) => {
		Tab = value;
	});
	applyOverride(overrides.TabContainer, (value) => {
		TabContainer = value;
	});
	applyOverride(overrides.ensureAllTabsAvailability, (value) => {
		ensureAllTabsAvailability = value;
	});
	applyOverride(overrides.getTranslations, (value) => {
		getTranslations = value;
	});
	applyOverride(overrides.getCssRule, (value) => {
		getCssRule = value;
	});
	applyOverride(overrides.getCssSelector, (value) => {
		getCssSelector = value;
	});
	applyOverride(overrides.getCurrentHref, (value) => {
		getCurrentHref = value;
	});
	applyOverride(overrides.getPinnedSpecificKey, (value) => {
		getPinnedSpecificKey = value;
	});
	applyOverride(overrides.getSettings, (value) => {
		getSettings = value;
	});
	applyOverride(overrides.getStyleSettings, (value) => {
		getStyleSettings = value;
	});
	applyOverride(overrides.injectStyle, (value) => {
		injectStyle = value;
	});
	applyOverride(overrides.performLightningRedirect, (value) => {
		performLightningRedirect = value;
	});
	applyOverride(overrides.showToast, (value) => {
		showToast = value;
	});
	applyOverride(overrides.updateModalBodyOverflow, (value) => {
		updateModalBodyOverflow = value;
	});
	applyOverride(overrides.open, (value) => {
		applyGlobalOverride("open", value);
	});
	oldSettingsBySurface.clear();

	return {
		_buildCssRules,
		_getLinkTarget,
		_getPseudoRules,
		_getPseudoSelector,
		_isPseudoRule,
		areArraysEqual,
		createInputElement,
		createManageTabRow,
		createSldsModalShell,
		createTextCell,
		generateCheckboxWithLabel,
		generateHelpWith_i_popup,
		generateInput,
		generateManageTabsModal,
		generateOpenOtherOrgModal,
		generateRadioButtons,
		generateRequired,
		generateReviewSponsorSvgs,
		generateRowTemplate,
		generateSection,
		generateSldsFileInput,
		generateSldsModal,
		generateSldsModalWithTabList,
		generateSldsPromptModal,
		generateSldsToastMessage,
		generateStyleFromSettings,
		generateTableWithCheckboxes,
		generateTutorialElements,
		generateUpdateTabModal,
		getRng_n_digits,
		handleLightningLinkClick,
		MODAL_ID,
		sldsConfirm,
		wereSettingsUpdated,
	};
}
