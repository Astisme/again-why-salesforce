import { test } from "#test";
import { assertEquals } from "#test";
import "../../mocks.test.ts";
import { getSavedOrgSuggestions } from "../../../src/salesforce/orgAutocomplete.js";

test("saved organization suggestions are unique and preserve first-seen order", () => {
	const tabs = [
		{ org: "acme", url: "one" },
		{ org: "other", url: "two" },
		{ org: "acme", url: "three" },
		{ url: "https://third.lightning.force.com/lightning/page" },
	];
	assertEquals(getSavedOrgSuggestions(tabs), [
		"acme",
		"other",
		"third",
	]);
});

test("saved organization suggestions can exclude the current organization", () => {
	const tabs = [{ org: "current" }, { org: "saved" }];
	assertEquals(getSavedOrgSuggestions(tabs, "current"), ["saved"]);
});

test("tabs without an organization are ignored", () => {
	assertEquals(getSavedOrgSuggestions([{}, { org: "" }]), []);
});
