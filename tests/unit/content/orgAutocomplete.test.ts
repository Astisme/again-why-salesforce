import { describe, expect, test } from "bun:test";
import Tab from "../../src/core/tab.js";
import { getSavedOrgSuggestions } from "../../src/salesforce/orgAutocomplete.js";

describe("saved organization suggestions", () => {
	test("deduplicates organizations and preserves first occurrence", () => {
		const tabs = [
			{ org: "acme", url: "one" },
			{ org: "other", url: "two" },
			{ org: "acme", url: "three" },
			{ url: "https://third.lightning.force.com/lightning/page" },
		];
		expect(getSavedOrgSuggestions(tabs, Tab)).toEqual(["acme", "other", "third"]);
	});

	test("excludes the current organization when requested", () => {
		const tabs = [{ org: "current" }, { org: "saved" }];
		expect(getSavedOrgSuggestions(tabs, Tab, "current")).toEqual(["saved"]);
	});

	test("ignores tabs without a usable organization", () => {
		expect(getSavedOrgSuggestions([{ org: "" }, { url: "not a valid url" }], Tab)).toEqual([]);
	});
});
