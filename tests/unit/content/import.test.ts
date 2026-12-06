import { test } from "#test";
import "../../mocks.test.ts";
import { assertEquals } from "#test";
import { waitForNextTask } from "../../async.test.ts";
import { EXTENSION_NAME } from "../../../src/core/constants.js";
import { createImportModule } from "../../../src/salesforce/import.js";
import { MockElement } from "../ui/mock-dom.test.ts";

const importId = `${EXTENSION_NAME}-import`;

/**
 * Builds an import element id for tests.
 *
 * @param {string} suffix Id suffix.
 * @return {string} Import element id.
 */
function importElementId(suffix: string) {
	return `${importId}-${suffix}`;
}

let fileSequence = 0;

type ImportModule = {
	__getInputModalParent: () => MockElement | null | undefined;
	__setInputModalParent: (value: MockElement | null) => void;
	createImportModal: () => Promise<void>;
	filterForUnexpectedTabKeys: (
		tabs?: Record<string, unknown>[] | null,
	) => unknown[];
	generateSldsImport: () => Promise<{
		closeButton: MockElement;
		inputContainer: MockElement;
		saveButton: MockElement;
	}>;
	getTabsFromJSON: (
		jsonWithTabs?: Record<string, unknown> | null,
	) => unknown[];
	getPendingFiles: () => FileLike[];
	makeValidTabs: (
		tabs?: Record<string, unknown>[] | null,
		mapping?: { label?: string; org?: string; url?: string },
	) => unknown[];
	readFile: (files: FileLike[] | FileLike) => Promise<void>;
	readChangeOrDropFiles: (event: {
		dataTransfer?: {
			files?: FileLike[];
			items?: { getAsFile: () => FileLike | null }[];
		};
		preventDefault: () => void;
		target?: { files?: FileLike[] };
	}) => Promise<void>;
	showFileImport: () => Promise<void>;
	showTabSelectThenImport: (
		files?: FileLike[],
		importConfig?: Record<string, boolean | string | null>,
	) => Promise<void>;
};

type FileLike = {
	fullPath?: string;
	isDirectory?: boolean;
	lastModified?: number;
	name?: string;
	path?: string;
	size?: number;
	text: () => Promise<string>;
	type: string;
	webkitRelativePath?: string;
};

type RenderedMockElement = MockElement & {
	disabled: boolean;
	files?: FileLike[];
	textContent: string;
	type: string;
	value: string;
};

type SfAfterSetPayload = {
	shouldReload?: boolean;
	tabs?: {
		importTabs: (
			json: string,
			config: Record<string, boolean | string | null>,
		) => Promise<number>;
	} | null;
	what?: string;
};

type ImportFixture = {
	appendCount: { value: number };
	changeTarget: MockElement;
	cleanup: () => void;
	closeClicks: { value: number };
	fileCheckboxes: Record<string, MockElement>;
	getFileCount: () => RenderedMockElement | null;
	getFileError: () => RenderedMockElement | null;
	getFileRows: () => RenderedMockElement[];
	getFileSummary: () => RenderedMockElement | null;
	hangerChildren: MockElement[];
	inputContainer: RenderedMockElement;
	importCalls: {
		config: Record<string, boolean | string | null>;
		json: string;
	}[];
	injectStyleCalls: {
		id: string;
		options: { css?: string; link?: string };
	}[];
	modalListCalls: Record<string, unknown>[];
	module: ImportModule;
	modalBuildCount: { value: number };
	saveButton: RenderedMockElement;
	selectedCancelButton: RenderedMockElement;
	selectedCloseButton: RenderedMockElement;
	selectedSaveButton: RenderedMockElement;
	setModalPresent: (value: boolean) => void;
	setSetupImportPresent: (value: boolean) => void;
	toasts: { message: string | unknown[]; status?: string }[];
};

/**
 * Minimal TabContainer replacement supporting the import flow's `instanceof` checks.
 */
class MockTabContainer {
	static keyPinnedTabsNo = "pinnedTabsNo";
	static keyTabs = "tabs";
	pinned: number;
	#tabs: unknown[];

	/**
	 * Creates a throwaway tab container.
	 *
	 * @param {{ pinned?: number; tabs?: unknown[]; }} [options={}] Initial state.
	 */
	constructor({
		pinned = 0,
		tabs = [],
	}: { pinned?: number; tabs?: unknown[] } = {}) {
		this.pinned = pinned;
		this.#tabs = [...tabs];
	}

	/**
	 * Creates a container instance matching the real static helper.
	 *
	 * @param {{ pinned?: number; tabs?: unknown[]; }} [options={}] Initial state.
	 * @return {MockTabContainer} Container instance.
	 */
	static getThrowawayInstance(
		options: { pinned?: number; tabs?: unknown[] } = {},
	) {
		return new MockTabContainer(options);
	}

	/**
	 * Pushes tabs into the container.
	 *
	 * @param {unknown[]} tabs Tabs to append.
	 * @return {void}
	 */
	push(tabs: unknown[]) {
		this.#tabs.push(...tabs);
	}

	/**
	 * Sorts tabs by URL, matching the behavior the test relies on.
	 *
	 * @param {{ sortBy: string; }} _options Sort options.
	 * @param {boolean} _sync Sync flag.
	 * @return {void}
	 */
	sort(_options: { sortBy: string }, _sync: boolean) {
		this.#tabs = [...this.#tabs].sort((a, b) =>
			String((a as Record<string, unknown>).url ?? "").localeCompare(
				String((b as Record<string, unknown>).url ?? ""),
			),
		);
	}

	/**
	 * Serializes the container.
	 *
	 * @return {string} JSON payload.
	 */
	toString() {
		return JSON.stringify({ pinned: this.pinned, tabs: this.#tabs });
	}
}

/**
 * Creates a JSON-like file stub.
 *
 * @param {string} type Mime type.
 * @param {string} contents File contents.
 * @param {string} [name=""] Optional file name.
 * @return {FileLike} File stub.
 */
function createFile(type: string, contents: string, name = ""): FileLike {
	const sequence = fileSequence++;
	const fileName = name || `file-${sequence}.json`;
	return {
		lastModified: sequence,
		name: fileName,
		size: contents.length,
		text: () => Promise.resolve(contents),
		type,
	};
}

/**
 * Creates a rendered mock element with mutable DOM properties used by import tests.
 *
 * @param {string} tagName Element tag name.
 * @return {RenderedMockElement} Rendered element stub.
 */
function createRenderedElement(tagName: string): RenderedMockElement {
	const element = new MockElement(tagName) as RenderedMockElement;
	let textContent = "";
	Object.defineProperty(element, "textContent", {
		configurable: true,
		get: () => textContent,
		set: (value: string) => {
			textContent = value;
			element.children = [];
		},
	});
	element.disabled = false;
	element.textContent = "";
	element.type = "";
	element.value = "";
	return element;
}

/**
 * Loads import.js with configurable selection and file-import behavior.
 *
 * @param {Object} options Fixture options.
 * @param {Record<string, boolean>} [options.checkboxState={}] Initial checkbox state.
 * @param {Error | null} [options.generateModalError=null] Error thrown while creating the input modal.
 * @param {boolean} [options.hasExistingModal=false] Whether another modal is already open.
 * @param {number} [options.importCount=2] Count returned by importTabs.
 * @param {((json: string) => Promise<number>) | null} [options.importResult=null] Optional asynchronous import result.
 * @param {string} [options.currentHref="https://current-org.lightning.force.com/lightning/setup/SetupOneHome/home"] Current page href.
 * @param {boolean} [options.clearInputModalParentOnRemove=false] Whether removing the save button clears the module modal parent.
 * @param {boolean} [options.missingModalParentOnce=false] Whether the first modal generation returns a null parent.
 * @param {boolean} [options.selectedAll=false] Whether all tabs were selected in the pick modal.
 * @param {unknown[]} [options.selectedTabs=[]] Tabs selected in the pick modal.
 * @return {ImportFixture} Loaded fixture.
 */
function loadImportModule({
	checkboxState = {},
	clearInputModalParentOnRemove = false,
	currentHref = "https://current-org.lightning.force.com/lightning/setup/SetupOneHome/home",
	generateModalError = null,
	hasExistingModal = false,
	importCount = 2,
	importResult = null,
	missingModalParentOnce = false,
	selectedAll = false,
	selectedTabs = [],
}: {
	checkboxState?: Record<string, boolean>;
	clearInputModalParentOnRemove?: boolean;
	currentHref?: string;
	generateModalError?: Error | null;
	hasExistingModal?: boolean;
	importCount?: number;
	importResult?: ((json: string) => Promise<number>) | null;
	missingModalParentOnce?: boolean;
	selectedAll?: boolean;
	selectedTabs?: unknown[];
}) {
	const selectTabsId = `${importId}-select-tabs`;
	const metadataId = `${importId}-metadata`;
	const overwriteId = `${importId}-overwrite`;
	const otherOrgId = `${importId}-other-org`;
	const closeModalId = `${importId}-modal-close`;
	const fileCheckboxes: Record<string, MockElement> = {};
	const modalParent = new MockElement("div") as MockElement & {
		querySelector: (selector: string) => MockElement | null;
	};
	const article = new MockElement("article");
	const saveButton = createRenderedElement(
		"button",
	) as RenderedMockElement & {
		remove: () => void;
	};
	const closeButton = new MockElement("button");
	const fileInputWrapper = new MockElement("div");
	const inputContainer = createRenderedElement("input");
	const selectedModalParent = new MockElement("div");
	const selectedSaveButton = createRenderedElement("button");
	const selectedCloseButton = createRenderedElement("button");
	const selectedCancelButton = createRenderedElement("button");
	const modalHanger = new MockElement("div");
	const changeTarget = new MockElement("div");
	const toasts: { message: string | unknown[]; status?: string }[] = [];
	const afterSetCalls: SfAfterSetPayload[] = [];
	const importCalls: {
		config: Record<string, boolean | string | null>;
		json: string;
	}[] = [];
	const hangerChildren: MockElement[] = [];
	const appendCount = { value: 0 };
	const closeClicks = { value: 0 };
	const modalListCalls: Record<string, unknown>[] = [];
	const createdElements: RenderedMockElement[] = [];
	const injectStyleCalls: {
		id: string;
		options: { css?: string; link?: string };
	}[] = [];
	let modalPresent = false;
	let modalBuildCount = 0;
	let clearedInputModalParent = false;
	let setInputModalParent: ((value: MockElement | null) => void) | null =
		null;
	let setupImportPresent = false;

	saveButton.remove = () => {
		if (clearInputModalParentOnRemove && !clearedInputModalParent) {
			clearedInputModalParent = true;
			modalPresent = false;
			setInputModalParent?.(null);
		}
		appendCount.value++;
	};
	closeButton.click = () => {
		modalPresent = false;
		closeClicks.value++;
		return closeButton.dispatchEvent(new Event("click"));
	};
	selectedCloseButton.click = () => {
		closeClicks.value++;
		return selectedCloseButton.dispatchEvent(new Event("click"));
	};
	modalHanger.appendChild = (child) => {
		hangerChildren.push(child);
		return child;
	};
	changeTarget.addEventListener =
		MockElement.prototype.addEventListener.bind(changeTarget);
	modalParent.querySelector = (selector: string) => {
		const id = selector.slice(1);
		return fileCheckboxes[id] ?? null;
	};
	for (const [id, checked] of Object.entries({
		[selectTabsId]: false,
		[metadataId]: false,
		[overwriteId]: false,
		[otherOrgId]: false,
		...checkboxState,
	})) {
		const checkbox = new MockElement("input");
		checkbox.id = id;
		checkbox.checked = checked;
		fileCheckboxes[id] = checkbox;
	}
	const mockDocument = {
		createElement: (tagName: string) => {
			const element = createRenderedElement(tagName);
			createdElements.push(element);
			return element;
		},
		createElementNS: (_namespace: string, tagName: string) => {
			const element = createRenderedElement(tagName);
			createdElements.push(element);
			return element;
		},
		getElementById: (id: string) => {
			if (id === importId) {
				return changeTarget;
			}
			if (id === closeModalId) {
				return closeButton;
			}
			if (id === "awsf-modal") {
				return modalPresent || hasExistingModal ? modalParent : null;
			}
			return null;
		},
	};
	const hadDocument = "document" in globalThis;
	const originalDocument = (globalThis as { document?: unknown }).document;
	const hadBrowser = "browser" in globalThis;
	const originalBrowser = (globalThis as { browser?: unknown }).browser;
	Object.defineProperty(globalThis, "browser", {
		configurable: true,
		value: {
			i18n: {
				getMessage: (key: string) => key,
			},
			runtime: {
				getURL: (path: string) => `chrome-extension://unit${path}`,
				getManifest: () => ({
					homepage_url: "https://github.com/example/repo",
					optional_host_permissions: [],
					version: "1.0.0",
				}),
				sendMessage: () => undefined,
			},
		},
		writable: true,
	});
	Object.defineProperty(globalThis, "document", {
		configurable: true,
		value: mockDocument,
		writable: true,
	});
	const module = createImportModule({
		BROWSER: {
			runtime: {
				getURL: (path: string) => `chrome-extension://unit${path}`,
			},
		},
		EXTENSION_NAME,
		HIDDEN_CLASS: "hidden",
		MODAL_ID: "awsf-modal",
		TOAST_ERROR: "error",
		TOAST_WARNING: "warning",
		Tab: {
			extractOrgName: (url: string) =>
				new URL(url).hostname.split(".")[0],
			hasUnexpectedKeys: (tab: Record<string, unknown>) =>
				Object.keys(tab).some(
					(key) =>
						!["label", "url", "org", "tabTitle", "title"].includes(
							key,
						),
				),
		},
		TabContainer: MockTabContainer,
		ensureAllTabsAvailability: () =>
			Promise.resolve({
				importTabs: (
					json: string,
					config: Record<string, boolean | string | null>,
				) => {
					importCalls.push({ config, json });
					return importResult?.(json) ?? Promise.resolve(importCount);
				},
			}),
		getTranslations: (message: string | string[]) =>
			Promise.resolve(
				Array.isArray(message)
					? message.map((item) => `translated:${item}`)
					: `translated:${message}`,
			),
		generateCheckboxWithLabel: (
			id: string,
			_label: string,
			checked: boolean,
		) => {
			const existingCheckbox = fileCheckboxes[id];
			if (existingCheckbox != null) {
				return Promise.resolve(existingCheckbox);
			}
			const checkbox = new MockElement("input");
			checkbox.id = id;
			checkbox.checked = checked;
			fileCheckboxes[id] = checkbox;
			return Promise.resolve(checkbox);
		},
		generateSection: () =>
			Promise.resolve({
				divParent: new MockElement("div"),
				section: new MockElement("section"),
			}),
		generateSldsFileInput: () =>
			Promise.resolve({
				fileInputWrapper,
				inputContainer,
			}),
		generateSldsModal: () =>
			Promise.resolve({
				...(generateModalError == null
					? {}
					: (() => {
							throw generateModalError;
						})()),
				article,
				closeButton,
				modalParent: (() => {
					const currentBuildCount = modalBuildCount;
					modalBuildCount += 1;
					modalPresent = true;
					return missingModalParentOnce && currentBuildCount === 0
						? (null as unknown as MockElement & {
								querySelector: (
									selector: string,
								) => MockElement | null;
							})
						: modalParent;
				})(),
				saveButton,
			}),
		generateSldsModalWithTabList: (
			_tabs: unknown,
			options: Record<string, unknown>,
		) => {
			modalListCalls.push(options);
			return Promise.resolve({
				cancelButton: selectedCancelButton,
				closeButton: selectedCloseButton,
				getSelectedTabs: () => ({
					selectedAll,
					tabs: selectedTabs,
				}),
				modalParent: selectedModalParent,
				saveButton: selectedSaveButton,
			});
		},
		getModalHanger: () => modalHanger,
		getCurrentHref: () => currentHref,
		getSetupTabUl: () => ({
			querySelector: () =>
				setupImportPresent ? new MockElement("div") : null,
		}),
		injectStyle: (id: string, options: { css?: string; link?: string }) => {
			injectStyleCalls.push({ id, options });
			return new MockElement("style");
		},
		showToast: (message: string | unknown[], status?: string) => {
			toasts.push({ message, status });
		},
		sf_afterSet: (message: SfAfterSetPayload) => {
			afterSetCalls.push(message);
		},
	}) as unknown as ImportModule;
	setInputModalParent = module.__setInputModalParent;

	return {
		appendCount,
		changeTarget,
		cleanup: () => {
			if (hadDocument) {
				Object.defineProperty(globalThis, "document", {
					configurable: true,
					value: originalDocument,
					writable: true,
				});
			} else {
				delete (globalThis as { document?: unknown }).document;
			}
			if (hadBrowser) {
				Object.defineProperty(globalThis, "browser", {
					configurable: true,
					value: originalBrowser,
					writable: true,
				});
			} else {
				delete (globalThis as { browser?: unknown }).browser;
			}
		},
		closeClicks,
		fileCheckboxes,
		getFileCount: () =>
			createdElements.find(
				(element) => element.id === importElementId("file-count"),
			) ?? null,
		getFileError: () =>
			createdElements.find(
				(element) => element.id === importElementId("file-error"),
			) ?? null,
		getFileRows: () => {
			const fileList = createdElements.find(
				(element) => element.id === importElementId("file-list"),
			);
			return (fileList?.children as RenderedMockElement[]) ?? [];
		},
		getFileSummary: () => {
			const fileError = createdElements.find(
				(element) => element.id === importElementId("file-error"),
			);
			const fileList = createdElements.find(
				(element) => element.id === importElementId("file-list"),
			);
			return (
				(createdElements.find(
					(element) =>
						element.children.includes(fileError as MockElement) &&
						element.children.includes(fileList as MockElement),
				) as RenderedMockElement | undefined) ?? null
			);
		},
		hangerChildren,
		inputContainer,
		importCalls,
		injectStyleCalls,
		modalListCalls,
		module,
		modalBuildCount: {
			get value() {
				return modalBuildCount;
			},
		},
		saveButton,
		selectedCancelButton,
		selectedCloseButton,
		selectedSaveButton,
		setModalPresent: (value: boolean) => {
			modalPresent = value;
		},
		setSetupImportPresent: (value: boolean) => {
			setupImportPresent = value;
		},
		toasts,
	};
}

test("import blocks opening a second modal", async () => {
	const fixture = await loadImportModule({});
	try {
		fixture.setSetupImportPresent(true);

		await fixture.module.createImportModal();

		assertEquals(fixture.toasts, [
			{
				message: "error_close_other_modal",
				status: "error",
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import blocks opening when another modal element is already present", async () => {
	const fixture = await loadImportModule({
		hasExistingModal: true,
	});
	try {
		await fixture.module.createImportModal();

		assertEquals(fixture.toasts, [
			{
				message: "error_close_other_modal",
				status: "error",
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import shows the file modal and imports valid JSON files directly", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("metadata")]: true,
		},
		importCount: 3,
	});

	try {
		await fixture.module.createImportModal();
		assertEquals(fixture.hangerChildren.length, 1);
		assertEquals(fixture.injectStyleCalls[0], {
			id: `${importId}-css`,
			options: {
				link: "chrome-extension://unit/salesforce/css/import.css",
			},
		});

		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify([{ label: "A", url: "/a", org: "org" }]),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: true,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify([{ label: "A", url: "/a", org: "org" }]),
			},
		]);
		assertEquals(fixture.closeClicks.value, 1);
		assertEquals(fixture.toasts, [
			{
				message: ["import_successful", 3, "tabs"],
				status: undefined,
			},
		]);
		assertEquals(fixture.module.getPendingFiles(), []);
		assertEquals(fixture.saveButton.disabled, true);
	} finally {
		fixture.cleanup();
	}
});

test("import maps supported external formats without manual tab selection", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							bookmarks: [
								{
									title: "Bookmark",
									url: "/bookmark",
									org: "org",
								},
							],
						}),
					),
					createFile(
						"application/json",
						JSON.stringify([
							{
								tabTitle: "Why",
								url: "/why",
								org: "org",
								extra: true,
							},
						]),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();

		assertEquals(fixture.modalListCalls, []);
		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify({
					pinned: 0,
					tabs: [
						{
							label: "Bookmark",
							url: "/bookmark",
							org: "org",
						},
					],
				}),
			},
			{
				config: {
					currentOrg: null,
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: true,
					resetTabs: false,
				},
				json: JSON.stringify({
					pinned: 0,
					tabs: [{ label: "Why", url: "/why", org: "org" }],
				}),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import toggles the other-org checkbox visibility when overwrite changes", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.generateSldsImport();
		const overwriteCheckbox =
			fixture.fileCheckboxes[importElementId("overwrite")];
		const otherOrgCheckbox =
			fixture.fileCheckboxes[importElementId("other-org")];

		assertEquals(otherOrgCheckbox.classList.contains("hidden"), true);
		overwriteCheckbox.dispatchEvent(new Event("change"));
		assertEquals(otherOrgCheckbox.classList.contains("hidden"), false);
		overwriteCheckbox.dispatchEvent(new Event("change"));
		assertEquals(otherOrgCheckbox.classList.contains("hidden"), true);
	} finally {
		fixture.cleanup();
	}
});

test("import pinned checkbox shows only when metadata import is unchecked", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.generateSldsImport();
		const metadataCheckbox =
			fixture.fileCheckboxes[importElementId("metadata")];
		const pinnedCheckbox =
			fixture.fileCheckboxes[importElementId("pinned")];

		assertEquals(pinnedCheckbox.checked, false);
		assertEquals(pinnedCheckbox.classList.contains("hidden"), false);
		metadataCheckbox.checked = true;
		metadataCheckbox.dispatchEvent(new Event("change"));
		assertEquals(pinnedCheckbox.classList.contains("hidden"), false);
		metadataCheckbox.checked = false;
		metadataCheckbox.dispatchEvent(new Event("change"));
		assertEquals(pinnedCheckbox.classList.contains("hidden"), false);
	} finally {
		fixture.cleanup();
	}
});

test("import passes current org when preserving other orgs during overwrite", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("overwrite")]: true,
			[importElementId("other-org")]: true,
		},
		currentHref:
			"https://current-org.lightning.force.com/lightning/setup/SetupOneHome/home",
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify([{ label: "A", url: "/a" }]),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					currentOrg: "current-org",
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: true,
					resetTabs: true,
				},
				json: JSON.stringify([{ label: "A", url: "/a" }]),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import can opt out of pinned count while metadata is unchecked", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("pinned")]: false,
		},
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							pinned: 1,
							tabs: [{ label: "A", url: "/a" }],
						}),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls[0].config.importPinnedTabs, false);
	} finally {
		fixture.cleanup();
	}
});

test("import exposes the current file-modal parent for isolated state checks", async () => {
	const fixture = await loadImportModule({});

	try {
		assertEquals(fixture.module.__getInputModalParent(), undefined);
		await fixture.module.generateSldsImport();
		assertEquals(fixture.module.__getInputModalParent() == null, false);
		fixture.module.__setInputModalParent(null);
		assertEquals(fixture.module.__getInputModalParent(), null);
	} finally {
		fixture.cleanup();
	}
});

test("import rejects non-JSON files and surfaces the validation toast", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [createFile("text/plain", "not-json", "not-json.txt")],
			},
			type: "change",
		} as unknown as Event);

		assertEquals(fixture.toasts, [
			{
				message: "import_invalid_file",
				status: "error",
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import reads dropped files from dataTransfer.items when files is empty", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		await fixture.module.readChangeOrDropFiles({
			dataTransfer: {
				files: [],
				items: [
					{
						getAsFile: () =>
							createFile(
								"",
								JSON.stringify([
									{
										label: "ItemDrop",
										url: "/item",
										org: "org",
									},
								]),
								"item-drop.json",
							),
					},
				],
			},
			preventDefault() {},
		});
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify([
					{
						label: "ItemDrop",
						url: "/item",
						org: "org",
					},
				]),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import resets only once across direct multi-file drop imports", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("overwrite")]: true,
			[importElementId("other-org")]: true,
			[importElementId("pinned")]: true,
		},
	});

	try {
		await fixture.module.createImportModal();
		await fixture.module.readChangeOrDropFiles({
			dataTransfer: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							pinned: 1,
							tabs: [
								{
									label: "First",
									url: "/first",
									org: "org-a",
								},
							],
						}),
						"first.json",
					),
					createFile(
						"application/json",
						JSON.stringify({
							pinned: 1,
							tabs: [
								{
									label: "Second",
									url: "/second",
									org: "org-b",
								},
							],
						}),
						"second.json",
					),
				],
			},
			preventDefault() {},
			type: "drop",
		} as unknown as {
			dataTransfer?: {
				files?: FileLike[];
				items?: { getAsFile: () => FileLike | null }[];
			};
			preventDefault: () => void;
			target?: { files?: FileLike[] };
		});
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					currentOrg: "current-org",
					importMetadata: false,
					importPinnedTabs: true,
					preserveOtherOrg: true,
					resetTabs: true,
				},
				json: JSON.stringify({
					pinned: 1,
					tabs: [{ label: "First", url: "/first", org: "org-a" }],
				}),
			},
			{
				config: {
					currentOrg: null,
					importMetadata: false,
					importPinnedTabs: true,
					preserveOtherOrg: true,
					resetTabs: false,
				},
				json: JSON.stringify({
					pinned: 1,
					tabs: [{ label: "Second", url: "/second", org: "org-b" }],
				}),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import imports queued files in upload order after explicit Import click", async () => {
	const fixture = loadImportModule({ importCount: 3 });

	try {
		await fixture.module.generateSldsImport();
		const first = createFile(
			"application/json",
			'[{"label":"First","url":"/first"}]',
			"first.json",
		);
		const second = createFile(
			"application/json",
			'[{"label":"Second","url":"/second"}]',
			"second.json",
		);
		await fixture.module.readFile([first, second]);
		assertEquals(fixture.importCalls, []);

		await fixture.saveButton.click();

		assertEquals(
			fixture.importCalls.map(({ json }) => json),
			[
				'[{"label":"First","url":"/first"}]',
				'[{"label":"Second","url":"/second"}]',
			],
		);
	} finally {
		fixture.cleanup();
	}
});

test("import reads every queued file and imports valid files after a read failure", async () => {
	const fixture = loadImportModule({});
	const reads: string[] = [];

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile([
			{
				name: "first.json",
				type: "application/json",
				text: () => {
					reads.push("first");
					return Promise.resolve(
						'[{"label":"First","url":"/first"}]',
					);
				},
			},
			{
				name: "broken.json",
				type: "application/json",
				text: () => {
					reads.push("broken");
					return Promise.reject(new Error("file-read-failed"));
				},
			},
		]);

		await fixture.saveButton.click();

		assertEquals(reads, ["first", "broken"]);
		assertEquals(
			fixture.importCalls.map(({ json }) => json),
			['[{"label":"First","url":"/first"}]'],
		);
		assertEquals(fixture.closeClicks.value, 1);
		assertEquals(fixture.toasts, [
			{
				message: ["error_import", "file-read-failed"],
				status: "error",
			},
			{
				message: ["import_successful", 2, "tabs"],
				status: undefined,
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import reads single Firefox drop item with overwrite and pinned import", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("overwrite")]: true,
			[importElementId("other-org")]: true,
			[importElementId("pinned")]: true,
		},
	});

	try {
		await fixture.module.createImportModal();
		await fixture.module.readChangeOrDropFiles({
			dataTransfer: {
				files: [],
				items: [
					{
						getAsFile: () =>
							createFile(
								"",
								JSON.stringify({
									pinnedTabsNo: 1,
									tabs: [
										{
											label: "ItemDrop",
											url: "/item",
											org: "org",
										},
									],
								}),
								"item-drop.json",
							),
					},
				],
			},
			preventDefault() {},
		});
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					currentOrg: "current-org",
					importMetadata: false,
					importPinnedTabs: true,
					preserveOtherOrg: true,
					resetTabs: true,
				},
				json: JSON.stringify({
					pinnedTabsNo: 1,
					tabs: [{ label: "ItemDrop", url: "/item", org: "org" }],
				}),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import lets the user pick tabs before importing and warns on empty selection", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
			[importElementId("overwrite")]: true,
			[importElementId("other-org")]: true,
		},
		selectedTabs: [],
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							pinnedTabsNo: 2,
							tabs: [{ label: "A", url: "/b", org: "org" }],
						}),
						"picker.json",
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();
		await fixture.selectedSaveButton.click();

		assertEquals(fixture.modalListCalls, [
			{
				backButtonLabel: "back",
				explainer: "select_tabs_import",
				saveButtonLabel: "import",
				tabGroups: [
					{
						fileName: "picker.json",
						tabs: [{ label: "A", url: "/b", org: "org" }],
					},
				],
				title: "import_tabs",
			},
		]);
		assertEquals(fixture.toasts.at(-1), {
			message: "error_no_tabs_selected",
			status: "warning",
		});
		assertEquals(fixture.importCalls, []);
	} finally {
		fixture.cleanup();
	}
});

test("import maps supported external formats and imports the selected tabs", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
		selectedAll: true,
		selectedTabs: [{ label: "Mapped", url: "/mapped", org: "org" }],
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							bookmarks: [
								{
									title: "Mapped",
									url: "/mapped",
									org: "org",
								},
							],
							pinnedTabsNo: 1,
						}),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();
		await fixture.selectedSaveButton.click();

		assertEquals(fixture.closeClicks.value, 3);
		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify({
					pinned: 1,
					tabs: [{ label: "Mapped", url: "/mapped", org: "org" }],
				}),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import maps WhySalesforce tab arrays through the select flow", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
		selectedAll: false,
		selectedTabs: [{ label: "Mapped", url: "/mapped", org: "org" }],
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify([
							{
								tabTitle: "Mapped",
								url: "/mapped",
								org: "org",
								extra: true,
							},
						]),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();
		await fixture.selectedSaveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify({
					pinned: 0,
					tabs: [{ label: "Mapped", url: "/mapped", org: "org" }],
				}),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import closes the open file modal before showing the tab picker", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
		selectedTabs: [{ label: "Mapped", url: "/mapped", org: "org" }],
	});

	try {
		await fixture.module.createImportModal();
		fixture.setModalPresent(true);
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({
							pinnedTabsNo: 1,
							tabs: [
								{
									label: "Mapped",
									url: "/mapped",
									org: "org",
								},
							],
						}),
					),
				],
			},
			type: "change",
		} as unknown as Event);
		await fixture.saveButton.click();

		assertEquals(fixture.closeClicks.value, 1);
		assertEquals(fixture.modalListCalls.length, 1);
	} finally {
		fixture.cleanup();
	}
});

test("import surfaces unknown file structures through the drop handler", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
	});

	try {
		await fixture.module.createImportModal();
		await fixture.changeTarget.dispatchEvent({
			dataTransfer: {
				files: [
					createFile(
						"application/json",
						JSON.stringify({ unsupported: true }),
						"unsupported.json",
					),
				],
			},
			preventDefault() {},
			type: "drop",
		} as unknown as Event);

		await fixture.saveButton.click();

		assertEquals(fixture.toasts, []);
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["unsupported.json"],
		);
		assertEquals(
			fixture.getFileRows()[0].getAttribute("aria-invalid"),
			"true",
		);
		assertEquals(
			fixture
				.getFileRows()[0]
				.classList.contains("salesforce-import-file-row-error"),
			true,
		);
		assertEquals(fixture.saveButton.disabled, true);
		assertEquals(
			fixture
				.getFileError()
				?.children[1]?.children.map(
					(file) => (file as RenderedMockElement).textContent,
				),
			["unsupported.json"],
		);
		assertEquals(fixture.modalListCalls, []);
	} finally {
		fixture.cleanup();
	}
});

test("import rejects null and unsupported bookmark payloads through getTabsFromJSON", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
	});

	try {
		assertEquals(fixture.module.getTabsFromJSON(null), []);
		assertEquals(
			fixture.module.getTabsFromJSON({
				bookmarks: [{ label: "Broken", url: "/broken", org: "org" }],
			}),
			[],
		);
	} finally {
		fixture.cleanup();
	}
});

test("import maps WhySalesforce fallback tabs through getTabsFromJSON", async () => {
	const fixture = await loadImportModule({
		checkboxState: {
			[importElementId("select-tabs")]: true,
		},
	});

	try {
		assertEquals(
			fixture.module.getTabsFromJSON({
				tabs: [
					{
						tabTitle: "Mapped",
						url: "/mapped",
						org: "org",
						extra: true,
					},
				],
			}),
			[{ label: "Mapped", url: "/mapped", org: "org" }],
		);
	} finally {
		fixture.cleanup();
	}
});

test("import returns empty arrays for null tab collections and preserves mapped fields", async () => {
	const fixture = await loadImportModule({});

	try {
		assertEquals(fixture.module.makeValidTabs(null), []);
		assertEquals(fixture.module.filterForUnexpectedTabKeys(null), []);
		assertEquals(
			fixture.module.makeValidTabs(
				[{ destination: "/mapped", name: "Mapped", orgName: "org" }],
				{ label: "name", org: "orgName", url: "destination" },
			),
			[{ label: "Mapped", url: "/mapped", org: "org" }],
		);
	} finally {
		fixture.cleanup();
	}
});

test("import closes the existing modal inside showTabSelectThenImport", async () => {
	const fixture = await loadImportModule({});

	try {
		fixture.setModalPresent(true);
		await fixture.module.showTabSelectThenImport(
			[
				createFile(
					"application/json",
					JSON.stringify({
						pinnedTabsNo: 1,
						tabs: [{ label: "A", url: "/a", org: "org" }],
					}),
				),
			],
			{},
		);

		assertEquals(fixture.closeClicks.value, 1);
		assertEquals(fixture.modalListCalls.length, 1);
	} finally {
		fixture.cleanup();
	}
});

test("import attaches the drop reader directly", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		await fixture.module.readChangeOrDropFiles({
			dataTransfer: {
				files: [
					createFile(
						"application/json",
						JSON.stringify([
							{
								label: "Drop",
								url: "/drop",
								org: "org",
							},
						]),
					),
				],
			},
			preventDefault() {},
		});
		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, [
			{
				config: {
					importMetadata: false,
					importPinnedTabs: false,
					preserveOtherOrg: false,
					resetTabs: false,
				},
				json: JSON.stringify([
					{ label: "Drop", url: "/drop", org: "org" },
				]),
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import prevents default drag behavior over the drop area", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		let defaultPrevented = false;
		let propagationStopped = false;
		await fixture.changeTarget.dispatchEvent({
			preventDefault() {
				defaultPrevented = true;
			},
			stopPropagation() {
				propagationStopped = true;
			},
			type: "dragover",
		} as unknown as Event);

		assertEquals(defaultPrevented, true);
		assertEquals(propagationStopped, true);
		assertEquals(
			fixture.changeTarget.classList.contains(
				"salesforce-import-drag-active",
			),
			true,
		);

		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			stopPropagation() {},
			type: "dragleave",
		} as unknown as Event);
		assertEquals(
			fixture.changeTarget.classList.contains(
				"salesforce-import-drag-active",
			),
			false,
		);
	} finally {
		fixture.cleanup();
	}
});

test("import imports valid pending files after one file read fails", async () => {
	const fixture = await loadImportModule({});

	try {
		await fixture.module.createImportModal();
		await fixture.module.readFile(
			createFile(
				"application/json",
				JSON.stringify([
					{
						label: "Single",
						url: "/single",
						org: "org",
					},
				]),
			),
		);
		await fixture.module.readFile({
			text: () => Promise.reject(new Error("broken-file")),
			type: "application/json",
		});

		await fixture.saveButton.click();

		assertEquals(fixture.importCalls.length, 1);
		assertEquals(fixture.module.getPendingFiles(), []);
		assertEquals(fixture.toasts, [
			{
				message: ["error_import", "broken-file"],
				status: "error",
			},
			{
				message: ["import_successful", 2, "tabs"],
				status: undefined,
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import retries file-modal rendering when the modal parent is cleared after generation", async () => {
	const fixture = await loadImportModule({
		clearInputModalParentOnRemove: true,
	});

	try {
		await fixture.module.showFileImport();

		assertEquals(fixture.appendCount.value, 0);
		assertEquals(fixture.hangerChildren.length, 1);
	} finally {
		fixture.cleanup();
	}
});

test("import surfaces modal creation failures", async () => {
	const fixture = await loadImportModule({
		generateModalError: new Error("boom"),
	});

	try {
		await fixture.module.createImportModal();

		assertEquals(
			(fixture.toasts[0].message as unknown as Error).message,
			"boom",
		);
		assertEquals(fixture.toasts[0].status, "error");
	} finally {
		fixture.cleanup();
	}
});

test("import accumulates picker and drop files, rejects duplicate identities, and renders removable rows", async () => {
	const fixture = loadImportModule({});

	try {
		await fixture.module.generateSldsImport();
		assertEquals(fixture.saveButton.disabled, true);
		const first = createFile(
			"application/json",
			'[{"label":"First","url":"/first"}]',
			"first.json",
		);
		first.path = "/exports/first.json";
		const pathDuplicate = {
			...first,
			name: "renamed.json",
			text: () =>
				Promise.resolve('[{"label":"Duplicate","url":"/duplicate"}]'),
		};
		const fallback = createFile(
			"application/json",
			'[{"label":"Fallback","url":"/fallback"}]',
			"fallback.json",
		);
		const fallbackDuplicate = { ...fallback };

		await fixture.module.readFile(first);
		await fixture.module.readChangeOrDropFiles({
			dataTransfer: {
				files: [pathDuplicate, fallback, fallbackDuplicate],
			},
			preventDefault() {},
		});
		await waitForNextTask();

		assertEquals(
			fixture.module.getPendingFiles().map((file) => ({
				lastModified: file.lastModified,
				name: file.name,
				path: file.path,
				size: file.size,
			})),
			[
				{
					lastModified: first.lastModified,
					name: "first.json",
					path: first.path,
					size: first.size,
				},
				{
					lastModified: fallback.lastModified,
					name: "fallback.json",
					path: undefined,
					size: fallback.size,
				},
			],
		);
		assertEquals(fixture.toasts, [
			{
				message: [
					"import_duplicate_files",
					"renamed.json",
					"fallback.json",
				],
				status: "warning",
			},
		]);
		assertEquals(fixture.getFileCount()?.textContent, "2 translated:files");
		const rows = fixture.getFileRows();
		assertEquals(
			rows.map(
				(row) => (row.children[0] as RenderedMockElement).textContent,
			),
			["first.json", "fallback.json"],
		);
		assertEquals(
			rows.map((row) => row.children[0].title),
			["first.json", "fallback.json"],
		);
		assertEquals(
			rows.map((row) => row.children[1].getAttribute("aria-label")),
			["translated:remove_file", "translated:remove_file"],
		);
		assertEquals(fixture.saveButton.disabled, false);

		await fixture.getFileRows()[0].children[1].click();
		await waitForNextTask();
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["fallback.json"],
		);
		assertEquals(fixture.getFileCount()?.textContent, "1 translated:file");
		await fixture.getFileRows()[0].children[1].click();
		assertEquals(fixture.module.getPendingFiles(), []);
		assertEquals(fixture.saveButton.disabled, true);
		assertEquals(
			fixture.getFileCount()?.classList.contains("hidden"),
			true,
		);
		assertEquals(fixture.getFileRows(), []);
	} finally {
		fixture.cleanup();
	}
});

test("import filters invalid files and directories and resets file input", async () => {
	const fixture = loadImportModule({});

	try {
		await fixture.module.createImportModal();
		const valid = createFile(
			"application/json",
			'[{"label":"Valid","url":"/valid"}]',
			"valid.json",
		);
		const directory = {
			...createFile(
				"application/json",
				'[{"label":"Directory","url":"/directory"}]',
				"directory.json",
			),
			isDirectory: true,
		};
		const invalid = createFile("text/plain", "not-json", "notes.txt");
		fixture.inputContainer.files = [valid, directory, invalid];
		fixture.inputContainer.value = "selected";

		await fixture.changeTarget.dispatchEvent({
			preventDefault() {},
			target: fixture.inputContainer,
			type: "change",
		} as unknown as Event);

		assertEquals(fixture.inputContainer.value, "");
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["valid.json"],
		);
		assertEquals(fixture.toasts, [
			{ message: "import_invalid_file", status: "error" },
			{ message: "import_invalid_file", status: "error" },
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import reads checkbox options when Import is clicked", async () => {
	const fixture = loadImportModule({});

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile(
			createFile(
				"application/json",
				'[{"label":"Options","url":"/options"}]',
				"options.json",
			),
		);
		fixture.fileCheckboxes[importElementId("metadata")].checked = true;
		fixture.fileCheckboxes[importElementId("pinned")].checked = true;
		fixture.fileCheckboxes[importElementId("overwrite")].checked = true;
		fixture.fileCheckboxes[importElementId("other-org")].checked = true;

		await fixture.saveButton.click();

		assertEquals(fixture.importCalls[0].config, {
			currentOrg: "current-org",
			importMetadata: true,
			importPinnedTabs: true,
			preserveOtherOrg: true,
			resetTabs: true,
		});
	} finally {
		fixture.cleanup();
	}
});

test("import prevalidation blocks every queued file when one structure is malformed or empty", async () => {
	const fixture = loadImportModule({});

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile([
			createFile(
				"application/json",
				'[{"label":"Valid","url":"/valid"}]',
				"valid.json",
			),
			createFile("application/json", "{malformed", "malformed.json"),
			createFile("application/json", "[]", "empty.json"),
		]);

		await fixture.saveButton.click();

		assertEquals(fixture.importCalls, []);
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["valid.json", "malformed.json", "empty.json"],
		);
		assertEquals(fixture.toasts, []);
		assertEquals(
			fixture.getFileSummary()?.children.map(({ id }) => id),
			[
				importElementId("file-error"),
				importElementId("file-count"),
				importElementId("file-list"),
			],
		);
		assertEquals(
			fixture
				.getFileError()
				?.children[1]?.children.map(
					(file) => (file as RenderedMockElement).textContent,
				),
			["malformed.json", "empty.json"],
		);
		const rows = fixture.getFileRows();
		assertEquals(
			rows.map((row) => row.getAttribute("aria-invalid")),
			[null, "true", "true"],
		);
		assertEquals(
			rows.map((row) =>
				row.classList.contains("salesforce-import-file-row-error"),
			),
			[false, true, true],
		);
		assertEquals(fixture.saveButton.disabled, true);

		await rows[1].children[1].click();
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["valid.json", "empty.json"],
		);
		assertEquals(fixture.saveButton.disabled, true);

		await fixture.getFileRows()[1].children[1].click();
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["valid.json"],
		);
		assertEquals(fixture.saveButton.disabled, false);
		assertEquals(
			fixture.getFileError()?.classList.contains("hidden"),
			true,
		);
	} finally {
		fixture.cleanup();
	}
});

test("import groups row-picker tabs by source filename for separator rows", async () => {
	const fixture = loadImportModule({
		checkboxState: { [importElementId("select-tabs")]: true },
		selectedTabs: [{ label: "First", url: "/first" }],
	});

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile([
			createFile(
				"application/json",
				JSON.stringify({ tabs: [{ label: "First", url: "/first" }] }),
				"first.json",
			),
			createFile(
				"application/json",
				JSON.stringify({ tabs: [{ label: "Second", url: "/second" }] }),
				"second.json",
			),
		]);

		await fixture.saveButton.click();

		assertEquals(fixture.modalListCalls, [
			{
				backButtonLabel: "back",
				explainer: "select_tabs_import",
				saveButtonLabel: "import",
				tabGroups: [
					{
						fileName: "first.json",
						tabs: [{ label: "First", url: "/first" }],
					},
					{
						fileName: "second.json",
						tabs: [{ label: "Second", url: "/second" }],
					},
				],
				title: "import_tabs",
			},
		]);
	} finally {
		fixture.cleanup();
	}
});

test("import Back and X restore pending modal state", async () => {
	const fixture = loadImportModule({
		checkboxState: { [importElementId("select-tabs")]: true },
		selectedTabs: [{ label: "Pending", url: "/pending" }],
	});

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile(
			createFile(
				"application/json",
				JSON.stringify({
					tabs: [{ label: "Pending", url: "/pending" }],
				}),
				"pending.json",
			),
		);
		await fixture.saveButton.click();
		await fixture.selectedCancelButton.click();

		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["pending.json"],
		);
		assertEquals(fixture.saveButton.disabled, false);
		await fixture.saveButton.click();
		await fixture.selectedCloseButton.click();

		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["pending.json"],
		);
		assertEquals(fixture.saveButton.disabled, false);
	} finally {
		fixture.cleanup();
	}
});

test("import retains pending files after runtime failure", async () => {
	const fixture = loadImportModule({
		importResult: async () => {
			throw new Error("runtime-failed");
		},
	});

	try {
		await fixture.module.generateSldsImport();
		await fixture.module.readFile(
			createFile(
				"application/json",
				'[{"label":"Retain","url":"/retain"}]',
				"retain.json",
			),
		);

		await fixture.saveButton.click();

		assertEquals(fixture.importCalls.length, 1);
		assertEquals(
			fixture.module.getPendingFiles().map((file) => file.name),
			["retain.json"],
		);
		assertEquals(fixture.saveButton.disabled, false);
		assertEquals(fixture.closeClicks.value, 0);
		assertEquals(fixture.toasts, [
			{
				message: ["error_import", "runtime-failed"],
				status: "error",
			},
		]);
	} finally {
		fixture.cleanup();
	}
});
