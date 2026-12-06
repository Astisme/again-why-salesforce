"use strict";

/**
 * Builds the import-flow IDs from the extension name.
 *
 * @param {string} extensionName Extension name used as id prefix.
 * @return {{
 *   closeModalId: string;
 *   importContainerId: string;
 *   importCssId: string;
 *   importDragActiveClass: string;
 *   importDuplicateWarningClass: string;
 *   importFileCountId: string;
 *   importFileErrorId: string;
 *   importFileListId: string;
 *   importFileId: string;
 *   importId: string;
 *   metadataId: string;
 *   otherOrgId: string;
 *   pinnedId: string;
 *   overwriteId: string;
 *   selectTabsId: string;
 * }} Import IDs.
 */
function buildImportIds(extensionName) {
	const importId = `${extensionName}-import`;
	return {
		closeModalId: `${importId}-modal-close`,
		importContainerId: `${importId}-container`,
		importCssId: `${importId}-css`,
		importDragActiveClass: `${importId}-drag-active`,
		importDuplicateWarningClass: `${importId}-duplicate-warning`,
		importFileCountId: `${importId}-file-count`,
		importFileErrorId: `${importId}-file-error`,
		importFileListId: `${importId}-file-list`,
		importFileId: `${importId}-file`,
		importId,
		metadataId: `${importId}-metadata`,
		otherOrgId: `${importId}-other-org`,
		pinnedId: `${importId}-pinned`,
		overwriteId: `${importId}-overwrite`,
		selectTabsId: `${importId}-select-tabs`,
	};
}

/**
 * Maps imported tab objects to valid tab keys.
 *
 * @param {Array<Record<string, unknown>>} [tabs=[]] Source tabs.
 * @param {Object} [mapping={}] Key mapping.
 * @param {string} [mapping.label="label"] Label key.
 * @param {string} [mapping.url="url"] URL key.
 * @param {string} [mapping.org="org"] Org key.
 * @return {Array<Record<string, unknown>>} Mapped tabs.
 */
function makeValidTabs(
	tabs = [],
	{ label = "label", url = "url", org = "org" } = {},
) {
	return (
		tabs?.map((tab) => ({
			label: tab[label],
			url: tab[url],
			org: tab[org],
		})) ?? []
	);
}

/**
 * Checks if a tab uses WhySalesforce export keys.
 *
 * @param {Record<string, unknown>} tab Tab to validate.
 * @return {boolean} Whether it matches.
 */
function isWhySalesforceTab(tab) {
	return tab?.label == null && tab?.tabTitle != null;
}

/**
 * Checks if a tab uses Salesforce Easy Navigator export keys.
 *
 * @param {Record<string, unknown>} tab Tab to validate.
 * @return {boolean} Whether it matches.
 */
function isSalesforceEasyNavigatorTab(tab) {
	return tab?.label == null && tab?.title != null;
}

/**
 * Normalizes file-like inputs into a plain array.
 *
 * @param {File | File[] | FileList | null | undefined} files Input files.
 * @return {File[]} Normalized file list.
 */
function normalizeFiles(files) {
	if (files == null) {
		return [];
	}
	if (Array.isArray(files)) {
		return files;
	}
	if (typeof files.length === "number") {
		return Array.from(files);
	}
	return [files];
}

/**
 * Returns true when the provided file can be treated as JSON.
 *
 * @param {File} file File to validate.
 * @return {boolean} Whether it is a JSON file.
 */
function isJsonFile(file) {
	const fileName = file?.name?.toLowerCase?.() ?? "";
	return file?.type === "application/json" || fileName.endsWith(".json");
}

/**
 * Returns a stable identity for a selected file.
 *
 * @param {File} file File to identify.
 * @return {string} File identity.
 */
function getFileIdentity(file) {
	const fileWithPath =
		/** @type {{ fullPath?: string; path?: string; webkitRelativePath?: string }} */ (
			file
		);
	const path =
		fileWithPath.path ??
		fileWithPath.fullPath ??
		fileWithPath.webkitRelativePath ??
		"";
	if (path !== "") {
		return `path:${path}`;
	}
	return `file:${file?.name ?? ""}:${file?.size ?? ""}:${file?.lastModified ?? ""}`;
}

/**
 * Prevents default drag behavior.
 *
 * @param {Event} event Drag event.
 * @return {void}
 */
function preventDragDefaults(event) {
	event.preventDefault?.();
	event.stopPropagation?.();
}

/**
 * Serializes imported tab-container-like values to JSON.
 *
 * @param {TabContainer} tabs Tab container instance or JSON-serializable value.
 * @return {string} Serialized tab payload.
 */
function serializeImportedTabs(tabs) {
	if (typeof tabs?.toJSON === "function") {
		return JSON.stringify(tabs.toJSON());
	}
	if (
		typeof tabs?.toString === "function" &&
		tabs.toString !== Object.prototype.toString
	) {
		return tabs.toString();
	}
	return JSON.stringify(tabs);
}

/**
 * Extracts files from a change/drop event.
 *
 * @param {Event} event Event containing files.
 * @return {File[]} Collected files.
 */
function getFilesFromChangeOrDropEvent(event) {
	const targetFiles = normalizeFiles(
		event.target?.files ?? event.dataTransfer?.files,
	);
	if (targetFiles.length > 0) {
		return targetFiles;
	}
	const transferItems = normalizeFiles(event.dataTransfer?.items);
	return transferItems
		.map((item) => item?.getAsFile?.())
		.filter((file) => file != null);
}

/**
 * Resets file input value so reselecting same file emits change.
 *
 * @param {Event} event File input event.
 * @return {void}
 */
function resetFileInput(event) {
	const target = event.target;
	if (target != null && "value" in target) {
		target.value = "";
	}
}

/**
 * Creates the import module API with injected dependencies.
 *
 * @param {Object} [options={}] Runtime options and dependencies.
 * @param {{
 *   runtime?: {
 *     getURL: (path: string) => string;
 *   };
 * }} [options.browserRef] Browser API reference.
 * @param {string} [options.extensionName=""] Extension name/id.
 * @param {string} [options.hiddenClass=""] Hidden CSS utility class.
 * @param {string} [options.modalId=""] Modal id used by generator modals.
 * @param {string} [options.toastError="error"] Error toast type.
 * @param {string} [options.toastWarning="warning"] Warning toast type.
 * @param {{
 *   hasUnexpectedKeys: (tab: Record<string, unknown>) => boolean;
 * }} [options.tabRef] Tab helper object.
 * @param {{
 *   keyPinnedTabsNo: string;
 *   keyTabs: string;
 *   getThrowawayInstance: (options?: { pinned?: number; tabs?: unknown[] }) => {
 *     sort: (options: Record<string, unknown>, shouldSync: boolean) => void;
 *     toString: () => string;
 *   };
 * }} [options.tabContainerRef] TabContainer helper object.
 * @param {() => Promise<{
 *   importTabs: (
 *     json: string,
 *     config: Record<string, boolean | string | null>,
 *   ) => Promise<number>;
 * }>} [options.ensureAllTabsAvailability] Saved-tab container resolver.
 * @param {(keys: string | string[]) => Promise<string | string[]>} [options.getTranslations] Translation resolver.
 * @param {(id: string, i18nKey: string, checked: boolean) => Promise<HTMLElement>} [options.generateCheckboxWithLabel] Checkbox generator.
 * @param {() => Promise<{ section: HTMLElement; divParent: HTMLElement }>} [options.generateSection] Section generator.
 * @param {(importId: string, fileInputId: string, accept: string) => Promise<{
 *   fileInputWrapper: HTMLElement;
 *   inputContainer: HTMLInputElement;
 * }>} [options.generateSldsFileInput] File input generator.
 * @param {(options: { modalTitle: string; saveButtonLabel?: string }) => Promise<{
 *   modalParent: HTMLElement | null;
 *   article: HTMLElement;
 *   saveButton: HTMLElement;
 *   closeButton: HTMLElement;
 *   buttonContainer?: HTMLElement;
 *   cancelButton?: HTMLElement;
 * }>} [options.generateSldsModal] Modal generator.
 * @param {(tabContainer: unknown, options: {
 *   title: string;
 *   saveButtonLabel: string;
 *   explainer: string;
 *   tabGroups?: Array<{ fileName: string; tabs: unknown[] }>;
 *   backButtonLabel?: string;
 * }) => Promise<{
 *   modalParent: HTMLElement;
 *   saveButton: HTMLElement;
 *   closeButton: HTMLElement;
 *   cancelButton?: HTMLElement;
 *   getSelectedTabs: () => { tabs: unknown[]; selectedAll: boolean };
 * }>} [options.generateSldsModalWithTabList] Tab-picker modal generator.
 * @param {(id: string, options: { css?: string; link?: string }) => unknown} [options.injectStyle] Style injector.
 * @param {(options?: Record<string, unknown>) => void} [options.sfAfterSet] Content post-update hook.
 * @param {(message: string | string[] | unknown[], status?: string) => void | Promise<void>} [options.showToast] Toast helper.
 * @param {() => string} [options.getCurrentHref] Current href resolver.
 * @param {() => { appendChild: (node: unknown) => unknown } | null} [options.getModalHanger] Modal hanger resolver.
 * @param {() => { querySelector: (selector: string) => unknown } | null} [options.getSetupTabUl] Setup-tab UL resolver.
 * @param {{
 *   createElement: (tagName: string) => HTMLElement;
 *   createElementNS: (namespace: string, tagName: string) => HTMLElement;
 *   getElementById: (id: string) => HTMLElement | null;
 * }} [options.documentRef=globalThis.document] Document-like object.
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
export function createImportPureModule({
	browserRef,
	extensionName = "",
	hiddenClass = "",
	modalId = "",
	toastError = "error",
	toastWarning = "warning",
	tabRef,
	tabContainerRef,
	ensureAllTabsAvailability,
	getTranslations,
	generateCheckboxWithLabel,
	generateSection,
	generateSldsFileInput,
	generateSldsModal,
	generateSldsModalWithTabList,
	injectStyle,
	sfAfterSet,
	showToast,
	getCurrentHref = () => globalThis.location?.href ?? "",
	getModalHanger,
	getSetupTabUl,
	documentRef = globalThis.document,
} = {}) {
	const ids = buildImportIds(extensionName);
	let inputModalParent;
	let importButton;
	let fileCountElement;
	let fileErrorElement;
	let fileListElement;
	let removeFileLabel = "remove_file";
	let invalidFilesMessage = "";
	let pendingFiles = [];
	const invalidFileIdentities = new Set();
	let pendingRenderVersion = 0;
	let preservePendingOnClose = false;
	let isImporting = false;

	/**
	 * Renders current pending files and updates Import button state.
	 *
	 * @return {void}
	 */
	function renderPendingFiles() {
		if (
			fileCountElement == null ||
			fileErrorElement == null ||
			fileListElement == null
		) {
			return;
		}
		const renderVersion = ++pendingRenderVersion;
		const invalidFiles = pendingFiles.filter((file) =>
			invalidFileIdentities.has(getFileIdentity(file)),
		);
		fileErrorElement.textContent = "";
		if (invalidFiles.length > 0) {
			fileErrorElement.classList.remove(hiddenClass);
			const errorMessage = documentRef.createElement("div");
			errorMessage.textContent = invalidFilesMessage;
			fileErrorElement.appendChild(errorMessage);
			const errorFileList = documentRef.createElement("ul");
			for (const file of invalidFiles) {
				const errorFile = documentRef.createElement("li");
				errorFile.textContent = file.name ?? "";
				errorFileList.appendChild(errorFile);
			}
			fileErrorElement.appendChild(errorFileList);
		} else {
			fileErrorElement.classList.add(hiddenClass);
		}
		fileCountElement.textContent = "";
		fileListElement.textContent = "";
		if (pendingFiles.length === 0) {
			fileCountElement.classList.add(hiddenClass);
			fileListElement.classList.add(hiddenClass);
		} else {
			fileCountElement.classList.remove(hiddenClass);
			fileListElement.classList.remove(hiddenClass);
			void getTranslations(
				pendingFiles.length === 1 ? "file" : "files",
			).then(
				(fileLabel) => {
					if (
						renderVersion === pendingRenderVersion &&
						pendingFiles.length > 0
					) {
						fileCountElement.textContent = `${pendingFiles.length} ${fileLabel}`;
					}
				},
				() => {},
			);
			for (const [index, file] of pendingFiles.entries()) {
				const row = documentRef.createElement("li");
				row.classList.add("salesforce-import-file-row");
				if (invalidFileIdentities.has(getFileIdentity(file))) {
					row.classList.add("salesforce-import-file-row-error");
					row.setAttribute("aria-invalid", "true");
					row.setAttribute("aria-describedby", ids.importFileErrorId);
				}
				const fileName = documentRef.createElement("span");
				fileName.textContent = file.name ?? "";
				fileName.title = file.name ?? "";
				row.appendChild(fileName);
				const removeButton = documentRef.createElement("button");
				removeButton.type = "button";
				removeButton.classList.add(
					"slds-button",
					"slds-button_icon",
					"salesforce-import-remove-file",
				);
				removeButton.setAttribute("aria-label", removeFileLabel);
				removeButton.title = removeFileLabel;
				const svg = documentRef.createElementNS(
					"http://www.w3.org/2000/svg",
					"svg",
				);
				svg.setAttribute("viewBox", "0 0 24 24");
				svg.setAttribute("aria-hidden", "true");
				const path = documentRef.createElementNS(
					"http://www.w3.org/2000/svg",
					"path",
				);
				path.setAttribute(
					"d",
					"M6 7h12m-9 0V5h6v2m-7 0 1 13h6l1-13M10 10v7m4-7v7",
				);
				svg.appendChild(path);
				removeButton.appendChild(svg);
				removeButton.addEventListener("click", () => {
					invalidFileIdentities.delete(getFileIdentity(file));
					pendingFiles.splice(index, 1);
					renderPendingFiles();
				});
				row.appendChild(removeButton);
				fileListElement.appendChild(row);
			}
		}
		if (importButton != null) {
			importButton.disabled =
				isImporting ||
				pendingFiles.length === 0 ||
				invalidFiles.length > 0;
		}
	}

	/**
	 * Shows one aggregated toast for duplicate files.
	 *
	 * @param {string[]} fileNames Duplicate filenames.
	 * @return {Promise<void>}
	 */
	async function showDuplicateFilesToast(fileNames) {
		if (fileNames.length > 0) {
			await showToast(
				["import_duplicate_files", ...fileNames],
				toastWarning,
			);
		}
	}

	/**
	 * Generates an SLDS import modal for importing tabs.
	 *
	 * @return {Promise<{
	 *   saveButton: HTMLElement,
	 *   closeButton: HTMLElement,
	 *   inputContainer: HTMLInputElement
	 * }>} Modal controls.
	 */
	async function generateSldsImport() {
		const [
			modalTitle,
			dupDesc0,
			dupDesc1,
			translatedRemoveFile,
			translatedInvalidFilesMessage,
		] = await getTranslations([
			"import_tabs",
			"import_duplicate_description_0",
			"import_duplicate_description_1",
			"remove_file",
			"import_invalid_files",
		]);
		removeFileLabel = translatedRemoveFile;
		invalidFilesMessage = translatedInvalidFilesMessage;
		const { modalParent, article, saveButton, closeButton, cancelButton } =
			await generateSldsModal({
				modalTitle,
				saveButtonLabel: "import",
			});
		inputModalParent = modalParent;
		importButton = saveButton;
		importButton.addEventListener("click", importPendingFiles);
		closeButton.id = ids.closeModalId;
		/**
		 * Clears pending files when input modal closes outside picker navigation.
		 *
		 * @return {void}
		 */
		const clearPendingFilesOnClose = () => {
			if (!preservePendingOnClose) {
				pendingFiles = [];
				invalidFileIdentities.clear();
				renderPendingFiles();
			}
			preservePendingOnClose = false;
		};
		closeButton.addEventListener("click", clearPendingFilesOnClose);
		cancelButton?.addEventListener("click", clearPendingFilesOnClose);
		const { section, divParent } = await generateSection();
		divParent.id = ids.importContainerId;
		divParent.classList.add("salesforce-import-container");
		article.appendChild(section);
		const { fileInputWrapper, inputContainer: generatedInputContainer } =
			await generateSldsFileInput(
				ids.importId,
				ids.importFileId,
				".json,application/json",
			);
		divParent.appendChild(fileInputWrapper);
		fileInputWrapper.classList.add("salesforce-import-drop-area");
		const fileSummary = documentRef.createElement("div");
		fileSummary.classList.add("salesforce-import-file-summary");
		fileErrorElement = documentRef.createElement("div");
		fileErrorElement.id = ids.importFileErrorId;
		fileErrorElement.classList.add(
			hiddenClass,
			"salesforce-import-file-error",
		);
		fileErrorElement.setAttribute("role", "alert");
		fileErrorElement.setAttribute("aria-live", "assertive");
		fileSummary.appendChild(fileErrorElement);
		fileCountElement = documentRef.createElement("div");
		fileCountElement.id = ids.importFileCountId;
		fileCountElement.classList.add(hiddenClass);
		fileSummary.appendChild(fileCountElement);
		fileListElement = documentRef.createElement("ul");
		fileListElement.id = ids.importFileListId;
		fileListElement.classList.add(
			hiddenClass,
			"salesforce-import-file-list",
		);
		fileSummary.appendChild(fileListElement);
		divParent.appendChild(fileSummary);
		injectStyle(ids.importCssId, {
			link: browserRef.runtime.getURL("/salesforce/css/import.css"),
		});
		const duplicateWarningPart0 = documentRef.createElement("div");
		duplicateWarningPart0.textContent = dupDesc0;
		duplicateWarningPart0.classList.add(
			ids.importDuplicateWarningClass,
			"salesforce-import-duplicate-warning",
		);
		divParent.append(duplicateWarningPart0);
		const duplicateWarningPart1 = documentRef.createElement("div");
		duplicateWarningPart1.textContent = dupDesc1;
		duplicateWarningPart1.classList.add(
			ids.importDuplicateWarningClass,
			"salesforce-import-duplicate-warning",
		);
		divParent.append(duplicateWarningPart1);
		const selectTabsCheckbox = await generateCheckboxWithLabel(
			ids.selectTabsId,
			"select_tabs_import",
			false,
		);
		divParent.appendChild(selectTabsCheckbox);
		const importMetadataCheckbox = await generateCheckboxWithLabel(
			ids.metadataId,
			"import_metadata",
			false,
		);
		divParent.appendChild(importMetadataCheckbox);
		const importPinnedCheckbox = await generateCheckboxWithLabel(
			ids.pinnedId,
			"import_pinned_tabs",
			false,
		);
		divParent.appendChild(importPinnedCheckbox);
		const overwriteCheckbox = await generateCheckboxWithLabel(
			ids.overwriteId,
			"overwrite_tabs",
			false,
		);
		divParent.appendChild(overwriteCheckbox);
		const otherOrgCheckbox = await generateCheckboxWithLabel(
			ids.otherOrgId,
			"preserve_org_tabs",
			true,
		);
		otherOrgCheckbox.classList.add(hiddenClass);
		divParent.appendChild(otherOrgCheckbox);
		overwriteCheckbox.addEventListener("change", () =>
			otherOrgCheckbox.classList.toggle(hiddenClass),
		);
		renderPendingFiles();
		return {
			saveButton,
			closeButton,
			inputContainer: generatedInputContainer,
		};
	}

	/**
	 * Imports the given tabs.
	 *
	 * @param {unknown[] | { toString: () => string }} [tabs=[]] Tabs to import.
	 * @param {Object} [importConfig={}] Import options.
	 * @param {boolean} [importConfig.resetTabs=false] Whether to overwrite existing tabs.
	 * @param {boolean} [importConfig.preserveOtherOrg=false] Whether to preserve other-org tabs.
	 * @param {boolean} [importConfig.importMetadata=false] Whether to import metadata.
	 * @param {boolean} [importConfig.importPinnedTabs=false] Whether to import pinned-tab count.
	 * @param {string|null} [importConfig.currentOrg=null] Current org for preserving only other-org tabs.
	 * @return {Promise<void>}
	 */
	async function launchImport(tabs = [], importConfig = {}) {
		const allTabs = await ensureAllTabsAvailability();
		let importedNum = 0;
		if (tabs instanceof tabContainerRef) {
			importedNum = await allTabs.importTabs(
				serializeImportedTabs(tabs),
				importConfig,
			);
		} else {
			importedNum = await tabs.reduce(
				async (previous, preparedFile, index) => {
					// Each import mutates shared tabs; finish it before reading the next file.
					const count = await previous;
					const fileImportConfig =
						index === 0
							? importConfig
							: {
									...importConfig,
									currentOrg: null,
									preserveOtherOrg: true,
									resetTabs: false,
								};
					return (
						count +
						(await allTabs.importTabs(
							preparedFile.normalizedJson,
							fileImportConfig,
						))
					);
				},
				Promise.resolve(0),
			);
		}
		isImporting = false;
		pendingFiles = [];
		invalidFileIdentities.clear();
		renderPendingFiles();
		documentRef.getElementById(ids.closeModalId)?.click();
		await showToast(["import_successful", importedNum, "tabs"]);
		sfAfterSet({
			what: "imported",
			tabs: allTabs,
		});
	}

	/**
	 * Returns whether the parsed payload already uses the native import shape.
	 *
	 * @param {unknown} parsedFile Parsed JSON payload.
	 * @return {boolean} Whether the payload can be imported as-is.
	 */
	function isNativeImportPayload(parsedFile) {
		if (Array.isArray(parsedFile)) {
			return (
				filterForUnexpectedTabKeys(parsedFile).length ===
				parsedFile.length
			);
		}
		const tabs = parsedFile?.[tabContainerRef.keyTabs];
		return (
			Array.isArray(tabs) &&
			filterForUnexpectedTabKeys(tabs).length === tabs.length
		);
	}

	/**
	 * Converts a parsed supported payload into native import JSON.
	 *
	 * @param {unknown} parsedFile Parsed JSON payload.
	 * @param {string} jsonString Original JSON payload.
	 * @return {string} Native or original JSON payload.
	 */
	function normalizeParsedImportJson(parsedFile, jsonString) {
		const tabs = Array.isArray(parsedFile)
			? getTabsFromJSON({ [tabContainerRef.keyTabs]: parsedFile })
			: getTabsFromJSON(parsedFile);
		if (tabs.length === 0 || isNativeImportPayload(parsedFile)) {
			return jsonString;
		}
		return serializeImportedTabs(
			tabContainerRef.getThrowawayInstance({
				tabs,
			}),
		);
	}

	/**
	 * Reads and validates all pending files before import mutation.
	 *
	 * @param {File[]} files Files to validate.
	 * @return {Promise<Array<{ file: File; parsed: unknown; json: string; normalizedJson: string; tabs: unknown[] }> | null>} Prepared files or null on validation failure.
	 */
	async function prepareImportFiles(files) {
		const results = await Promise.all(
			files.map(async (file) => {
				let json;
				try {
					json = await file.text();
				} catch (error) {
					await showToast(
						["error_import", error?.message ?? String(error)],
						toastError,
					);
					return null;
				}
				let parsed;
				try {
					parsed = JSON.parse(json);
				} catch {
					return { file };
				}
				try {
					const tabs = Array.isArray(parsed)
						? getTabsFromJSON({ [tabContainerRef.keyTabs]: parsed })
						: getTabsFromJSON(parsed);
					if (tabs.length === 0) {
						return { file };
					}
					return {
						file,
						json,
						normalizedJson: normalizeParsedImportJson(parsed, json),
						parsed,
						tabs,
					};
				} catch {
					return { file };
				}
			}),
		);
		const invalidFiles = results.filter(
			(result) => result != null && !("tabs" in result),
		);
		const preparedFiles = results.filter(
			(result) => result != null && "tabs" in result,
		);
		if (invalidFiles.length > 0) {
			for (const { file } of invalidFiles) {
				invalidFileIdentities.add(getFileIdentity(file));
			}
			return null;
		}
		return preparedFiles;
	}

	/**
	 * Extracts extension tabs with a custom mapping.
	 *
	 * @param {unknown} tabs Source tab list.
	 * @param {(tab: Record<string, unknown>) => boolean} validator Validator predicate.
	 * @param {Record<string, string>} mapping Tab key mapping.
	 * @return {Array<Record<string, unknown>>} Valid mapped tabs.
	 */
	function getTabsFromExtensions(tabs, validator, mapping) {
		return Array.isArray(tabs) && tabs.length > 0 && tabs.every(validator)
			? makeValidTabs(tabs, mapping)
			: [];
	}

	/**
	 * Removes tabs with unsupported keys.
	 *
	 * @param {Array<Record<string, unknown>> | null} [tabs=null] Tabs to filter.
	 * @return {Array<Record<string, unknown>>} Filtered tabs.
	 */
	function filterForUnexpectedTabKeys(tabs = null) {
		return tabs?.filter((tab) => !tabRef.hasUnexpectedKeys(tab)) ?? [];
	}

	/**
	 * Extracts supported tabs from a JSON payload.
	 *
	 * @param {Record<string, unknown> | null} [jsonWithTabs=null] Parsed JSON payload.
	 * @return {Array<Record<string, unknown>>} Extracted tabs.
	 */
	function getTabsFromJSON(jsonWithTabs = null) {
		if (jsonWithTabs == null) {
			return [];
		}
		const tabs = jsonWithTabs[tabContainerRef.keyTabs];
		if (tabs != null) {
			const validTabs = filterForUnexpectedTabKeys(tabs);
			return validTabs.length === tabs.length
				? validTabs
				: getTabsFromExtensions(tabs, isWhySalesforceTab, {
						label: "tabTitle",
					});
		}
		const bookmarks = jsonWithTabs.bookmarks;
		if (bookmarks != null) {
			return getTabsFromExtensions(
				bookmarks,
				isSalesforceEasyNavigatorTab,
				{ label: "title" },
			);
		}
		return [];
	}

	/**
	 * Reads import options from current input modal controls.
	 *
	 * @return {Record<string, boolean | string | null>} Import options.
	 */
	function readImportConfig() {
		const readChecked = (id) =>
			inputModalParent?.querySelector(`#${id}`)?.checked ?? false;
		const overwritePick = readChecked(ids.overwriteId);
		const otherOrgPick = readChecked(ids.otherOrgId);
		const importConfig = {
			resetTabs: overwritePick,
			preserveOtherOrg: otherOrgPick,
			importMetadata: readChecked(ids.metadataId),
			importPinnedTabs: readChecked(ids.pinnedId),
		};
		if (
			overwritePick &&
			otherOrgPick &&
			typeof tabRef.extractOrgName === "function"
		) {
			const currentOrg = tabRef.extractOrgName(getCurrentHref());
			if (currentOrg != null) {
				importConfig.currentOrg = currentOrg;
			}
		}
		return importConfig;
	}

	/**
	 * Presents a selectable list of tabs and imports the selected ones.
	 *
	 * @param {File[]} [files=[]] File list to parse.
	 * @param {Object} [importConfig={}] Import options.
	 * @param {Array<{ file: File; parsed: unknown; normalizedJson: string }>|null} [preparedFiles=null] Validated files.
	 * @return {Promise<void>}
	 */
	async function showTabSelectThenImport(
		files = [],
		importConfig = {},
		preparedFiles = null,
	) {
		if (documentRef.getElementById(modalId) != null) {
			preservePendingOnClose = true;
			documentRef.getElementById(ids.closeModalId)?.click();
		}
		const validatedFiles =
			preparedFiles ?? (await prepareImportFiles(files)) ?? [];
		if (validatedFiles.length === 0) return;
		const fileTabs = validatedFiles.map(({ parsed }) => parsed);
		const fileTabsIsArray = fileTabs.length > 1;
		const availableTabs = [];
		const tabGroups = [];
		for (const [index, fileTabsEntry] of fileTabs.entries()) {
			const tabs = Array.isArray(fileTabsEntry)
				? getTabsFromJSON({ [tabContainerRef.keyTabs]: fileTabsEntry })
				: getTabsFromJSON(fileTabsEntry);
			availableTabs.push(...tabs);
			tabGroups.push({
				fileName: validatedFiles[index].file.name ?? "",
				tabs,
			});
		}
		const importTabs = tabContainerRef.getThrowawayInstance({
			tabs: availableTabs,
		});
		const {
			modalParent,
			saveButton,
			closeButton,
			cancelButton,
			getSelectedTabs,
		} = await generateSldsModalWithTabList(importTabs, {
			backButtonLabel: "back",
			tabGroups,
			title: "import_tabs",
			saveButtonLabel: "import",
			explainer: "select_tabs_import",
		});
		getModalHanger().appendChild(modalParent);
		let pickerRestored = false;
		const restoreImportModal = () => {
			if (pickerRestored || isImporting) {
				return;
			}
			pickerRestored = true;
			if (inputModalParent != null) {
				getModalHanger().appendChild(inputModalParent);
			}
			isImporting = false;
			renderPendingFiles();
		};
		cancelButton?.addEventListener("click", restoreImportModal);
		closeButton.addEventListener("click", restoreImportModal);
		saveButton.addEventListener("click", async (event) => {
			event.preventDefault();
			const { tabs: pickedTabs, selectedAll } = getSelectedTabs();
			if (pickedTabs.length === 0) {
				return showToast("error_no_tabs_selected", toastWarning);
			}
			saveButton.disabled = true;
			isImporting = true;
			closeButton.click();
			const selectedTabContainer = tabContainerRef.getThrowawayInstance({
				tabs: pickedTabs,
				pinned:
					fileTabsIsArray || !selectedAll
						? 0
						: fileTabs[0][tabContainerRef.keyPinnedTabsNo],
			});
			try {
				await launchImport(selectedTabContainer, importConfig);
			} catch (error) {
				isImporting = false;
				restoreImportModal();
				await showToast(["error_import", error.message], toastError);
			}
		});
	}

	/**
	 * Validates pending files and starts selected import mode.
	 *
	 * @param {Event} event Import button event.
	 * @return {Promise<void>}
	 */
	async function importPendingFiles(event) {
		event.preventDefault?.();
		if (isImporting || pendingFiles.length === 0) {
			return;
		}
		isImporting = true;
		renderPendingFiles();
		const preparedFiles = await prepareImportFiles(pendingFiles);
		if (preparedFiles == null) {
			isImporting = false;
			renderPendingFiles();
			return;
		}
		const importConfig = readImportConfig();
		if (inputModalParent?.querySelector(`#${ids.selectTabsId}`)?.checked) {
			isImporting = false;
			renderPendingFiles();
			await showTabSelectThenImport(
				pendingFiles,
				importConfig,
				preparedFiles,
			);
			return;
		}
		try {
			await launchImport(preparedFiles, importConfig);
		} catch (error) {
			isImporting = false;
			renderPendingFiles();
			await showToast(["error_import", error.message], toastError);
		}
	}

	/**
	 * Reads and processes JSON files.
	 *
	 * @param {File | File[]} files File(s) to process.
	 * @return {Promise<void>}
	 */
	async function readFile(files) {
		const fileArray = normalizeFiles(files);
		const validFileArray = [];
		const duplicateFileNames = [];
		const invalidFiles = [];
		const fileIdentities = new Set(pendingFiles.map(getFileIdentity));
		for (const file of fileArray) {
			if (isJsonFile(file) && !file?.isDirectory) {
				const identity = getFileIdentity(file);
				if (fileIdentities.has(identity)) {
					duplicateFileNames.push(file.name ?? "");
					continue;
				}
				fileIdentities.add(identity);
				validFileArray.push(file);
			} else {
				invalidFiles.push(file);
			}
		}
		await Promise.all(
			invalidFiles.map(() =>
				Promise.resolve(showToast("import_invalid_file", toastError)),
			),
		);
		await showDuplicateFilesToast(duplicateFileNames);
		if (validFileArray.length === 0) {
			return;
		}
		pendingFiles.push(...validFileArray);
		renderPendingFiles();
	}

	/**
	 * Handles file input change/drop events.
	 *
	 * @param {Event} event Source event.
	 * @return {Promise<void>}
	 */
	function readChangeOrDropFiles(event) {
		const files = getFilesFromChangeOrDropEvent(event);
		resetFileInput(event);
		event.preventDefault();
		return readFile(files);
	}

	/**
	 * Marks drop area as active.
	 *
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {void}
	 */
	function markDropAreaAsActive(dropArea) {
		dropArea?.classList.add(
			ids.importDragActiveClass,
			"salesforce-import-drag-active",
		);
	}

	/**
	 * Removes drop-area active state.
	 *
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {void}
	 */
	function clearDropAreaActiveState(dropArea) {
		dropArea?.classList.remove(
			ids.importDragActiveClass,
			"salesforce-import-drag-active",
		);
	}

	/**
	 * Handles drag-enter.
	 *
	 * @param {Event} event Drag event.
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {void}
	 */
	function handleDropAreaDragEnter(event, dropArea) {
		preventDragDefaults(event);
		markDropAreaAsActive(dropArea);
	}

	/**
	 * Handles drag-over.
	 *
	 * @param {Event} event Drag event.
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {void}
	 */
	function handleDropAreaDragOver(event, dropArea) {
		preventDragDefaults(event);
		markDropAreaAsActive(dropArea);
	}

	/**
	 * Handles drag-leave.
	 *
	 * @param {Event} event Drag event.
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {void}
	 */
	function handleDropAreaDragLeave(event, dropArea) {
		preventDragDefaults(event);
		clearDropAreaActiveState(dropArea);
	}

	/**
	 * Handles file drop.
	 *
	 * @param {Event} event Drop event.
	 * @param {HTMLElement | null} dropArea Drop area element.
	 * @return {Promise<void>}
	 */
	function handleDropAreaDrop(event, dropArea) {
		preventDragDefaults(event);
		clearDropAreaActiveState(dropArea);
		return readFile(getFilesFromChangeOrDropEvent(event));
	}

	/**
	 * Attaches file-upload listeners.
	 *
	 * @return {void}
	 */
	function listenToFileUpload() {
		const dropArea = documentRef.getElementById(ids.importId);
		dropArea.addEventListener("change", readChangeOrDropFiles);
		dropArea.addEventListener("dragenter", (event) =>
			handleDropAreaDragEnter(event, dropArea),
		);
		dropArea.addEventListener("dragover", (event) =>
			handleDropAreaDragOver(event, dropArea),
		);
		dropArea.addEventListener("dragleave", (event) =>
			handleDropAreaDragLeave(event, dropArea),
		);
		dropArea.addEventListener("drop", (event) =>
			handleDropAreaDrop(event, dropArea),
		);
	}

	/**
	 * Displays the file import modal.
	 *
	 * @return {Promise<void>}
	 */
	async function showFileImport() {
		if (
			getSetupTabUl().querySelector(`#${ids.importId}`) != null ||
			documentRef.getElementById(modalId) != null
		) {
			return showToast("error_close_other_modal", toastError);
		}
		await generateSldsImport();
		if (inputModalParent == null) {
			return await showFileImport();
		}
		getModalHanger().appendChild(inputModalParent);
		listenToFileUpload();
	}

	/**
	 * Displays the file import modal and handles top-level failures.
	 *
	 * @return {Promise<void>}
	 */
	async function createImportModal() {
		try {
			await showFileImport();
		} catch (error) {
			await showToast(error, toastError);
		}
	}

	return {
		__getInputModalParent: () => inputModalParent,
		__setInputModalParent: (value) => {
			inputModalParent = value;
		},
		createImportModal,
		filterForUnexpectedTabKeys,
		generateSldsImport,
		getTabsFromJSON,
		makeValidTabs,
		readChangeOrDropFiles,
		readFile,
		showFileImport,
		showTabSelectThenImport,
		getPendingFiles: () => [...pendingFiles],
	};
}
