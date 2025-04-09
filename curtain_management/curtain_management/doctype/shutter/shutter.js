// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

// frappe.ui.form.on("Shutter", {
// 	refresh(frm) {

// 	},
// });
frappe.ui.form.on("Shutter Item", {
	async width(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async qty(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async height(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	},
    async slat_size(frm, ctd,cdn){
        const row = locals[ctd][cdn]
        await calculate_row(row, frm);
	}
   
});

async function calculate_row(row, frm) {
    row.box_size = getValueByHeight(row.height);
    row.box_width = row.width - 1;
    // slat_qty = ??
    row.slats_width = row.width - 8;
    row.gc_qty = 2*row.qty;
    row.gc_height = row.height - row.box_size;
    row.oct_qty = row.width - 9;
    frm.refresh_field('items');

}
function getValueByHeight(height) {
    if (height < 120) {
      return 15;
    } else if (height >= 120 && height <= 159) {
      return 16.5;
    } else if (height >= 160 && height <= 204) {
      return 18;
    } else if (height >= 205 && height <= 259) {
      return 20.5;
    } else if (height >= 260 && height <= 314) {
      return 25;
    } else if (height >= 315 && height <= 374) {
      return 30;
    } else if (height >= 375 && height <= 429) {
      return 35;
    } else {
      return 0;
    }
  }