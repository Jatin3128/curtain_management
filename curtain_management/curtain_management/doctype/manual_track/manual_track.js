// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Manual Track", {
	before_save(frm) {
        total_track = 0;
        frm.doc.items.forEach(item => {
            total_track += item.width*item.qty;
        });
        frm.set_value('total_track', total_track/100);
	},
    
    async address(frm){
        address_doc = await frappe.call({
            method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.get_address",
            args: {
                address: frm.doc.address
            }
        });
        frm.set_value('full_address', address_doc.message)
        
    },
    async customer(frm){
        let customer = await frappe.db.get_doc("Customer", frm.doc.customer)
        frm.set_value('address', customer.customer_primary_address)
        
    }
    
});
frappe.ui.form.on("Manual Track Item", {
	width(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        row.american_runner = calculateAmericanRunner(row.width, row.track_type);
        row.wave_runner = calculateWaveRunner(row.width, row.track_type);
        row.wave_tape = calculateWaveTape(row.width, row.tape);
        frm.refresh_field('items');
	},
    track_type(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        row.american_runner = calculateAmericanRunner(row.width, row.track_type);
        row.wave_runner = calculateWaveRunner(row.width, row.track_type);
        frm.refresh_field('items');
    },
    tape(frm, ctd,cdn){
        let row = locals[ctd][cdn];
        row.wave_tape = calculateWaveTape(row.width, row.tape);
        frm.refresh_field('items');
    }
});
function calculateAmericanRunner(width, track_type) {
    // If track_type is "American" or "Wave & American", return width/10 rounded up
    let result = (track_type === "American" || track_type === "Wave & American") ? width / 10 : 0;
    return Math.ceil(result);
}

function calculateWaveRunner(width, track_type) {
    // If track_type is "Wave" or "Wave & American", return width/100
    return (track_type === "Wave" || track_type === "Wave & American") ? (width / 100) : 0;
}

function calculateWaveTape(width, tape) {
    // Itape tape is "Wide Tape 14 cm" or "Small Tape 14 cm", multiply width/100 widthy 2.6; otherwise widthy 2.25, rounded to 1 track_typeecimal
    let value = (tape === "14" || tape === "14") ? (width / 100 * 2.6) : (width / 100 * 2.25);
    return Math.round(value * 10) / 10;
}