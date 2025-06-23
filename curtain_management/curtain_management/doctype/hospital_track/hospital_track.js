// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Hospital Track", {
	refresh(frm) {

	},
});
frappe.ui.form.on("Hospital Track Item", {
	async items_add(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        if (row){
            curtain_management = await frappe.db.get_doc("Curtain Management Settings");
            let item_map = curtain_management.item_map_hospital_track || [];
            if (item_map.length > 0) {
                await accessories_setup(row, frm, item_map);
            } else {
                frappe.msgprint(__("Please configure the item map in Curtain Management Settings."));
            }
        }
    }
});

async function accessories_setup(row, frm, item_map) {
    for (let item of item_map) {
            let key = item.item_key;
            row[key] = item.item_code;
        }
    frm.refresh_field('items');
}