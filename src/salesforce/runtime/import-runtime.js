"use strict";
import {
	BROWSER,
	EXTENSION_NAME,
	HIDDEN_CLASS,
	MODAL_ID,
	TOAST_ERROR,
	TOAST_WARNING,
} from "../../core/constants.js";
import { injectStyle } from "../../core/functions.js";
import Tab from "../../core/tab.js";
import {
	ensureAllTabsAvailability,
	TabContainer,
} from "../../core/tabContainer.js";
import { TranslationService } from "../../core/translator.js";

import {
	generateCheckboxWithLabel,
	generateSection,
	generateSldsFileInput,
	generateSldsModal,
	generateSldsModalWithTabList,
} from "../generator.js";
import { createImportPureModule } from "../module/import-module.js";
import { sf_afterSet } from "./content-runtime.js";
import { showToast } from "../toast.js";
import {
	getCurrentHref,
	getModalHanger,
	getSetupTabUl,
} from "../sf-elements.js";

/**
 * Creates the import module API with runtime defaults and override support.
 *
 * @param {Object} [overrides={}] Runtime overrides used by tests.
 * @param {{ runtime?: { getURL?: (path: string) => string } }} [overrides.BROWSER=BROWSER] Browser API object.
 * @param {string} [overrides.EXTENSION_NAME=EXTENSION_NAME] Extension name/id.
 * @param {string} [overrides.HIDDEN_CLASS=HIDDEN_CLASS] Hidden CSS utility class.
 * @param {string} [overrides.MODAL_ID=MODAL_ID] Modal id used by generator modals.
 * @param {string} [overrides.TOAST_ERROR=TOAST_ERROR] Error toast type.
 * @param {string} [overrides.TOAST_WARNING=TOAST_WARNING] Warning toast type.
 * @param {unknown} [overrides.Tab=Tab] Tab helper object.
 * @param {unknown} [overrides.TabContainer=TabContainer] TabContainer helper object.
 * @param {() => Promise<unknown>} [overrides.ensureAllTabsAvailability=ensureAllTabsAvailability] Saved-tab container resolver.
 * @param {(keys: string | string[]) => Promise<string | string[]>} [overrides.getTranslations=TranslationService.getTranslations] Translation resolver.
 * @param {(id: string, i18nKey: string, checked: boolean) => Promise<unknown>} [overrides.generateCheckboxWithLabel=generateCheckboxWithLabel] Checkbox generator.
 * @param {() => Promise<{ section: unknown; divParent: unknown }>} [overrides.generateSection=generateSection] Section generator.
 * @param {(importId: string, fileInputId: string, accept: string) => Promise<{ fileInputWrapper: unknown; inputContainer: unknown }>} [overrides.generateSldsFileInput=generateSldsFileInput] File input generator.
 * @param {(options: { modalTitle: string; saveButtonLabel?: string; cancelButtonLabel?: string }) => Promise<{ modalParent: unknown; article: unknown; saveButton: unknown; closeButton: unknown; cancelButton: unknown; buttonContainer: unknown }>} [overrides.generateSldsModal=generateSldsModal] Modal generator.
 * @param {(tabContainer: unknown, options: { title: string; saveButtonLabel: string; explainer: string; tabGroups?: Array<{ fileName: string; tabs: unknown[] }>; backButtonLabel?: string }) => Promise<{ modalParent: unknown; saveButton: unknown; closeButton: unknown; cancelButton: unknown; getSelectedTabs: () => { tabs: unknown[]; selectedAll: boolean } }>} [overrides.generateSldsModalWithTabList=generateSldsModalWithTabList] Tab-picker modal generator.
 * @param {(id: string, options: { css?: string; link?: string }) => unknown} [overrides.injectStyle=injectStyle] Style injector.
 * @param {(options: {
 *   shouldReload?: boolean;
 *   tabs?: {
 *     importTabs: (
 *       json: string,
 *       config: Record<string, boolean | string | null>,
 *     ) => Promise<number>;
 *   } | null;
 *   what?: string;
 * }) => void} [overrides.sf_afterSet=sf_afterSet] Content post-update hook.
 * @param {(message: string | unknown[], status?: string) => void | Promise<void>} [overrides.showToast=showToast] Toast helper.
 * @param {() => string} [overrides.getCurrentHref=getCurrentHref] Current href resolver.
 * @param {() => unknown} [overrides.getModalHanger=getModalHanger] Modal hanger resolver.
 * @param {() => unknown} [overrides.getSetupTabUl=getSetupTabUl] Setup-tab UL resolver.
 * @param {{
 *   createElement: (tagName: string) => HTMLElement;
 *   createElementNS: (namespace: string, tagName: string) => HTMLElement;
 *   getElementById: (id: string) => HTMLElement | null;
 * }} [overrides.documentRef=globalThis.document] Document-like object.
 * @return {{
 *   __getInputModalParent: () => unknown;
 *   __setInputModalParent: (value: unknown) => void;
 *   createImportModal: () => Promise<void>;
 *   filterForUnexpectedTabKeys: (tabs?: Record<string, unknown>[] | null) => unknown[];
 *   generateSldsImport: () => Promise<{
 *     closeButton: HTMLElement;
 *     inputContainer: HTMLInputElement;
 *     saveButton: HTMLElement;
 *   }>;
 *   getTabsFromJSON: (jsonWithTabs?: Record<string, unknown> | null) => unknown[];
 *   makeValidTabs: (
 *     tabs?: Record<string, unknown>[] | null,
 *     mapping?: { label?: string; org?: string; url?: string },
 *   ) => unknown[];
 *   readChangeOrDropFiles: (event: Event) => Promise<void>;
 *   readFile: (files: FileList | File[] | File) => Promise<void>;
 *   showFileImport: () => Promise<void>;
 *   showTabSelectThenImport: (files?: File[], importConfig?: Record<string, boolean | string | null>) => Promise<void>;
 *   getPendingFiles: () => File[];
 * }} Import module API.
 */
export function createImportModule(overrides = {}) {
	return createImportPureModule({
		browserRef: overrides.BROWSER ?? BROWSER,
		extensionName: overrides.EXTENSION_NAME ?? EXTENSION_NAME,
		hiddenClass: overrides.HIDDEN_CLASS ?? HIDDEN_CLASS,
		modalId: overrides.MODAL_ID ?? MODAL_ID,
		toastError: overrides.TOAST_ERROR ?? TOAST_ERROR,
		toastWarning: overrides.TOAST_WARNING ?? TOAST_WARNING,
		tabRef: overrides.Tab ?? Tab,
		tabContainerRef: overrides.TabContainer ?? TabContainer,
		ensureAllTabsAvailability:
			overrides.ensureAllTabsAvailability ?? ensureAllTabsAvailability,
		getTranslations:
			overrides.getTranslations ?? TranslationService.getTranslations,
		generateCheckboxWithLabel:
			overrides.generateCheckboxWithLabel ?? generateCheckboxWithLabel,
		generateSection: overrides.generateSection ?? generateSection,
		generateSldsFileInput:
			overrides.generateSldsFileInput ?? generateSldsFileInput,
		generateSldsModal: overrides.generateSldsModal ?? generateSldsModal,
		generateSldsModalWithTabList:
			overrides.generateSldsModalWithTabList ??
			generateSldsModalWithTabList,
		injectStyle: overrides.injectStyle ?? injectStyle,
		sfAfterSet: overrides.sf_afterSet ?? sf_afterSet,
		showToast: overrides.showToast ?? showToast,
		getCurrentHref: overrides.getCurrentHref ?? getCurrentHref,
		getModalHanger: overrides.getModalHanger ?? getModalHanger,
		getSetupTabUl: overrides.getSetupTabUl ?? getSetupTabUl,
		documentRef: overrides.documentRef ?? globalThis.document,
	});
}

/** @type {ReturnType<typeof createImportModule> | undefined} */
let importModule;

/**
 * Returns lazily created import module singleton.
 *
 * @return {ReturnType<typeof createImportModule>} Import module singleton.
 */
function getModule() {
	importModule ??= createImportModule();
	return importModule;
}

/**
 * Displays the import modal using runtime defaults.
 *
 * @return {Promise<void>}
 */
export function createImportModal() {
	return getModule().createImportModal();
}

/**
 * Test-only singleton lifecycle controls.
 */
export const __testHooks = {
	getModule: () => importModule,
	resetModule: () => {
		importModule = undefined;
	},
	setModule: (module) => {
		importModule = module;
	},
};
