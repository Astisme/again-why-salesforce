import { test } from "#test";
import { assertEquals } from "#test";
import { getSavedOrgSuggestions } from "../../../src/salesforce/orgAutocomplete.js";

const tabRef = {
	extractOrgName(value: string) {
		const match =
			/^(?:https?:\/\/)?([a-z0-9-]+)(?:\.lightning\.force\.com)?(?:\/|$)/i.exec(
				value,
			);
		if (match == null) throw new Error("invalid organization");
		return match[1];
	},
};

test("saved organization suggestions are unique and preserve first-seen order", () => {
	const tabs = [
		{ org: "acme", url: "one" },
		{ org: "other", url: "two" },
		{ org: "acme", url: "three" },
		{ url: "https://third.lightning.force.com/lightning/page" },
	];
	assertEquals(getSavedOrgSuggestions(tabs, tabRef), [
		"acme",
		"other",
		"third",
	]);
});

test("saved organization suggestions can exclude the current organization", () => {
	const tabs = [{ org: "current" }, { org: "saved" }];
	assertEquals(getSavedOrgSuggestions(tabs, tabRef, "current"), ["saved"]);
});

test("tabs without a usable organization are ignored", () => {
	assertEquals(
		getSavedOrgSuggestions(
			[{ org: "" }, { url: "not a valid url" }],
			tabRef,
		),
		[],
	);
});
