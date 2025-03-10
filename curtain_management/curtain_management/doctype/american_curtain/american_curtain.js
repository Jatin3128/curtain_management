// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("American Curtain", {
	refresh: function (frm) {
        // Ensure calculations run when form loads
        calculate_totals(frm);
    },
});
frappe.ui.form.on("American Curtain Item", {
	width: function (frm, cdt, cdn) {
        calculate_row_values(frm, cdt, cdn);
    },
    height: function (frm, cdt, cdn) {
        calculate_row_values(frm, cdt, cdn);
    },
    qty: function (frm, cdt, cdn) {
        calculate_row_values(frm, cdt, cdn);
    },
    fabric_fullness: function (frm, cdt, cdn) {
        calculate_row_values(frm, cdt, cdn);
    },
    sheer_fullness: function (frm, cdt, cdn) {
        calculate_row_values(frm, cdt, cdn);
    },
    items_remove: function (frm) {
        calculate_totals(frm);
    }
});

function calculate_quantities(frm, cdt, cdn) {
    let row = locals[cdt][cdn];

    if (row.width && row.height && row.fabric_fullness && row.fabric_roll_width && row.fabric_parts) {
        row.fabric_qty = ((row.width * (row.fabric_fullness / 100)) / row.fabric_roll_width) * row.height * row.fabric_parts;
    } else {
        row.fabric_qty = 0;
    }

    if (row.width && row.height && row.sheer_fullness && row.sheer_roll_width && row.sheer_parts) {
        row.sheer_qty = ((row.width * (row.sheer_fullness / 100)) / row.sheer_roll_width) * row.height * row.sheer_parts;
    } else {
        row.sheer_qty = 0;
    }

    frm.refresh_field("items");  // Refresh the table to reflect the changes
}




// Function to calculate row-wise values
function calculate_row_values(frm, cdt, cdn) {
let row = frappe.get_doc(cdt, cdn);

if (row.width && row.height && row.qty) {
    // Default Fabric & Sheer Roll Widths
    let fabric_roll_width = 280; // Default width in cm
    let sheer_roll_width = 280;  // Default width in cm

    // Calculate Fabric Parts & Sheer Parts
    row.fabric_parts = Math.ceil(row.width / fabric_roll_width) || 0;
    row.sheer_parts = Math.ceil(row.width / sheer_roll_width) || 0;

    // Calculate Fabric & Sheer Qty
    row.fabric_qty = row.width * row.qty * (row.fabric_fullness ? parseFloat(row.fabric_fullness) / 100 : 1);
    row.sheer_qty = row.width * row.qty * (row.sheer_fullness ? parseFloat(row.sheer_fullness) / 100 : 1);

    // Set calculated values
    frappe.model.set_value(cdt, cdn, "fabric_parts", row.fabric_parts);
    frappe.model.set_value(cdt, cdn, "sheer_parts", row.sheer_parts);
    frappe.model.set_value(cdt, cdn, "fabric_qty", row.fabric_qty);
    frappe.model.set_value(cdt, cdn, "sheer_qty", row.sheer_qty);
}
calculate_totals(frm);
}

// Function to calculate totals across all rows
function calculate_totals(frm) {
    let total_fabric_qty = 0;
    let total_sheer_qty = 0;
    let total_pieces = 0;

    for (let row of frm.doc.items){
        total_fabric_qty += row.fabric_qty || 0;
        total_sheer_qty += row.sheer_qty || 0;
        total_pieces += row.qty || 0;
    }

    frm.set_value("total_fabric", total_fabric_qty);
    frm.set_value("total_sheer", total_sheer_qty);
    frm.set_value("pieces", total_pieces);
}