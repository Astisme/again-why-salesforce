import { test } from "#test";
import { assertEquals } from "#test";
import Tab from "../../../src/core/tab.js";
import { getSavedOrgSuggestions } from "../../../src/salesforce/orgAutocomplete.js";

test("saved organization suggestions are unique and preserve first-seen order", () => {
	const tabs = [
		{ org: "acme", url: "one" },
		{ org: "other", url: "two" },
		{ org: "acme", url: "three" },
		{ url: "https://third.lightning.force.com/lightning/page" },
	];
	assertEquals(getSavedOrgSuggestions(tabs, Tab), ["acme", "other", "third"]);
});

test("saved organization suggestions can exclude the current organization", () => {
	const tabs = [{ org: "current" }, { org: "saved" }];
	assertEquals(getSavedOrgSuggestions(tabs, Tab, "current"), ["saved"]);
});

test("tabs without a usable organization are ignored", () => {
	assertEquals(getSavedOrgSuggestions([{ org: "" }, { url: "not a valid url" }], Tab), []);
});
