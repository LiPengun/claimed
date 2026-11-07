/* ==========================================================
   Claimed - js/staff-reports.js

   This page currently uses temporary demonstration data.
   No backend request is made here. When a confirmed GET endpoint
   is available, the sampleReports array can be replaced with data
   loaded from that endpoint.
   ========================================================== */

// Temporary demonstration data for designing and testing the page.
const sampleReports = [
	{
		id: "REP-1042",
		itemName: "Leather wallet",
		category: "Wallet / purse",
		colour: "Black",
		location: "Main entrance",
		dateLost: "18 Oct 2026",
		status: "unmatched",
		submittedBy: "alex.murphy@example.com",
		submittedOn: "18 Oct 2026, 14:32",
		description: "Small black leather wallet with a silver zip.",
		extraDetails: "May contain a student card and two bank cards."
	},
	{
		id: "REP-1041",
		itemName: "Samsung Galaxy S22",
		category: "Phone / device",
		colour: "Green",
		location: "Food court",
		dateLost: "17 Oct 2026",
		status: "matched",
		submittedBy: "jamie.chen@example.com",
		submittedOn: "17 Oct 2026, 19:08",
		description: "Green Samsung Galaxy S22 in a clear protective case.",
		extraDetails: "The lock screen shows a mountain photograph."
	},
	{
		id: "REP-1040",
		itemName: "Set of keys",
		category: "Keys",
		colour: "Silver",
		location: "Car park, row B",
		dateLost: "16 Oct 2026",
		status: "resolved",
		submittedBy: "sarah.kelly@example.com",
		submittedOn: "16 Oct 2026, 10:21",
		description: "Three keys on a blue fabric keyring.",
		extraDetails: "Returned to the owner after identity was confirmed."
	},
	{
		id: "REP-1039",
		itemName: "Navy jacket",
		category: "Clothing",
		colour: "Navy blue",
		location: "West stand",
		dateLost: "15 Oct 2026",
		status: "unmatched",
		submittedBy: "noah.byrne@example.com",
		submittedOn: "15 Oct 2026, 21:45",
		description: "Medium navy zip-up jacket with two front pockets.",
		extraDetails: "There is a small tear near the left cuff."
	},
	{
		id: "REP-1038",
		itemName: "Canvas backpack",
		category: "Bag / backpack",
		colour: "Red",
		location: "Reception desk",
		dateLost: "14 Oct 2026",
		status: "matched",
		submittedBy: "mia.walsh@example.com",
		submittedOn: "14 Oct 2026, 16:17",
		description: "Red canvas backpack with a white logo on the front.",
		extraDetails: "Contains a notebook and a reusable water bottle."
	},
	{
		id: "REP-1037",
		itemName: "Wireless earbuds",
		category: "Headphones",
		colour: "White",
		location: "North gate",
		dateLost: "13 Oct 2026",
		status: "resolved",
		submittedBy: "liam.oconnor@example.com",
		submittedOn: "13 Oct 2026, 12:04",
		description: "White wireless earbuds in a small charging case.",
		extraDetails: "Owner collected the item from the venue office."
	}
];

let activeStatus = "all";
let searchText = "";

const tableBody = document.getElementById("reports-table-body");
const emptyState = document.getElementById("empty-state");
const searchInput = document.getElementById("report-search");
const modal = document.getElementById("report-modal");
const modalDetails = document.getElementById("modal-details");
const modalTitle = document.getElementById("modal-title");
const modalReportId = document.getElementById("modal-report-id");

// Return only reports that match both the search and selected status.
function getVisibleReports() {
	const search = searchText.trim().toLowerCase();

	return sampleReports.filter(function (report) {
		const matchesStatus = activeStatus === "all" || report.status === activeStatus;
		const searchableText = [
			report.id,
			report.itemName,
			report.category,
			report.colour,
			report.location,
			report.dateLost,
			report.status
		].join(" ").toLowerCase();

		return matchesStatus && searchableText.includes(search);
	});
}

// Display a value in the table safely using textContent.
function createCell(className, value) {
	const cell = document.createElement("td");
	cell.className = className || "";
	cell.textContent = value;
	return cell;
}

function renderReports() {
	const visibleReports = getVisibleReports();
	tableBody.innerHTML = "";
	emptyState.hidden = visibleReports.length !== 0;

	visibleReports.forEach(function (report) {
		const row = document.createElement("tr");
		row.appendChild(createCell("report-id", report.id));
		row.appendChild(createCell("item-name", report.itemName));
		row.appendChild(createCell("", report.category));
		row.appendChild(createCell("", report.colour));
		row.appendChild(createCell("", report.location));
		row.appendChild(createCell("", report.dateLost));

		const statusCell = document.createElement("td");
		const statusBadge = document.createElement("span");
		statusBadge.className = "status-badge " + report.status;
		statusBadge.textContent = formatStatus(report.status);
		statusCell.appendChild(statusBadge);
		row.appendChild(statusCell);

		const actionCell = document.createElement("td");
		const viewButton = document.createElement("button");
		viewButton.type = "button";
		viewButton.className = "view-button";
		viewButton.textContent = "View details";
		viewButton.dataset.reportId = report.id;
		viewButton.addEventListener("click", function () {
			openDetails(report);
		});
		actionCell.appendChild(viewButton);
		row.appendChild(actionCell);

		tableBody.appendChild(row);
	});
}

function formatStatus(status) {
	return status.charAt(0).toUpperCase() + status.slice(1);
}

function updateSummary() {
	const total = sampleReports.length;
	const unmatched = sampleReports.filter(report => report.status === "unmatched").length;
	const matched = sampleReports.filter(report => report.status === "matched" || report.status === "resolved").length;

	document.getElementById("total-reports").textContent = total;
	document.getElementById("unmatched-reports").textContent = unmatched;
	document.getElementById("matched-reports").textContent = matched;
}

function openDetails(report) {
	modalTitle.textContent = report.itemName;
	modalReportId.textContent = report.id + " · " + formatStatus(report.status);
	modalDetails.innerHTML = "";

	const details = [
		["Category", report.category],
		["Colour", report.colour],
		["Location lost", report.location],
		["Date lost", report.dateLost],
		["Submitted by", report.submittedBy],
		["Submitted on", report.submittedOn],
		["Description", report.description],
		["Additional information", report.extraDetails]
	];

	details.forEach(function (detail) {
		const wrapper = document.createElement("div");
		const term = document.createElement("dt");
		const description = document.createElement("dd");
		term.textContent = detail[0];
		description.textContent = detail[1];
		wrapper.appendChild(term);
		wrapper.appendChild(description);
		modalDetails.appendChild(wrapper);
	});

	modal.hidden = false;
	document.getElementById("close-modal").focus();
}

function closeDetails() {
	modal.hidden = true;
}

searchInput.addEventListener("input", function () {
	searchText = searchInput.value;
	renderReports();
});

document.querySelectorAll(".filter-button").forEach(function (button) {
	button.addEventListener("click", function () {
		activeStatus = button.dataset.status;

		document.querySelectorAll(".filter-button").forEach(function (filterButton) {
			const isActive = filterButton === button;
			filterButton.classList.toggle("active", isActive);
			filterButton.setAttribute("aria-pressed", isActive ? "true" : "false");
		});

		renderReports();
	});
});

document.getElementById("close-modal").addEventListener("click", closeDetails);

modal.addEventListener("click", function (event) {
	if (event.target === modal) {
		closeDetails();
	}
});

document.addEventListener("keydown", function (event) {
	if (event.key === "Escape" && !modal.hidden) {
		closeDetails();
	}
});

updateSummary();
renderReports();
