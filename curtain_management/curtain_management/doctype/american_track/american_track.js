// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("American Track", {
async  refresh(frm){
        if (frm.doc.docstatus == 1 && !frm.doc.quotation) {
            frm.add_custom_button(__('Create Quotation'), async () => {
            
                let quotation_res = await frappe.call({
                    method: "curtain_management.curtain_management.doctype.american_track.american_track.create_quotation",
                    args: {
                        doc: frm.doc
                    }
                })
                if (quotation_res.message.status == "success") {
                    
                    let d = new frappe.ui.Dialog({
                        title: __("Quotation Created"),
                        fields: [
                            {
                                fieldname: 'message',
                                fieldtype: 'HTML',
                                options: __(`<p>Quotation ${quotation_res.message.quotation} has been created successfully</p>`)
                            }
                        ],
                        primary_action_label: __('Open Quotation'),
                        primary_action: () => {
                            frappe.set_route("Form", "Quotation", quotation_res.message.quotation)
                            d.hide();
                        },
                        secondary_action_label: __('Close'),
                        secondary_action: () => {
                            d.hide();
                        }
                    })
                
                    d.show();
                }
            });
            frm.change_custom_button_type('Create Quotation', null, 'primary');
        }

        if (frm.doc.docstatus === 1) {
            frm.add_custom_button(__('Create BOM'), async function() {
                
                await frappe.call({
                    method: "curtain_management.integration.sales.quotation.create_bom",
                    args: {
                        production_order: frm.doc.name,
                        production_doctype:  frm.doc.doctype
                    }
                })
            });

            
            frm.add_custom_button(__('Create Cash Challan'), async () => {
                console.log("Click")
                let df = new frappe.ui.Dialog({
                title: __('Select Production Order Doctype'),
                fields: [
                    {
                        label: __('Source Warehouse'),
                        fieldname: 'source_warehouse',
                        fieldtype: 'Link',
                        options: "Warehouse",
                        reqd: 1
                    }
                    
                ],
                primary_action_label: __('Create Cash Challan'),
                primary_action: async function(values) {

                    df.hide();
                    let res = await frappe.call({
                        method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.create_cash_challan", 
                        args: {
                            production_order_type: frm.doc.doctype,
                            production_order: frm.doc.name,
                            source_warehouse:values.source_warehouse
                        }
                    });

                    if (res.message.status === "success") {
                        let d = new frappe.ui.Dialog({
                            title: __("Cash Challan Created"),
                            fields: [
                                {
                                    fieldname: 'message',
                                    fieldtype: 'HTML',
                                    options: __(`<p>Cash Challan <b>${res.message.name}</b> has been created successfully.</p>`)
                                }
                            ],
                            primary_action_label: __('Open Challan'),
                            primary_action: () => {
                                frappe.set_route("Form", "Cash Challan", res.message.name);
                                d.hide();
                            },
                            secondary_action_label: __('Close'),
                            secondary_action: () => {
                                d.hide();
                            }
                        });
                        d.show();
                    } else {
                        frappe.msgprint(__('Failed to create Cash Challan: ') + res.message);
                    }
                }
            })
            df.show()
            });
    }
    },

});

frappe.ui.form.on("American Track Item", {
    width(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculate_sheer_parts(row);
        calculate_fabric_qty(row);
        calculate_sheer_qty(row);
        recalculate_track_items(row, frm);
    },
    height(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_qty(row);
        calculate_sheer_qty(row);
    },
    qty(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculate_sheer_parts(row);
        calculate_fabric_qty(row);
        calculate_sheer_qty(row);
        recalculate_track_items(row, frm);
    },
    fabric_fullness(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculate_fabric_qty(row);
    },
    sheer_fullness(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_sheer_parts(row);
        calculate_sheer_qty(row);
    },
    fabric_roll_width(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_fabric_parts(row);
        calculate_fabric_qty(row);
    },
    sheer_roll_width(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        calculate_sheer_parts(row);
        calculate_sheer_qty(row);
    },
    async track_type(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");

        await accessories_setup(row, frm, settings.track_line_items);
        await row_calculate(row, frm, settings.item_map_track_type);
    },
    async open_from(frm, cdt, cdn) {
        let row = locals[cdt][cdn];
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        await row_calculate(row, frm, settings.item_map_track_type);
    }
});

function calculate_fabric_parts(row) {
    if (!row.width || !row.fabric_fullness || !row.fabric_roll_width) return;
    row.fabric_parts = Math.round(((row.width * row.fabric_fullness) / row.fabric_roll_width) / 100);
    cur_frm.refresh_field("items");
}

function calculate_sheer_parts(row) {
    if (!row.width || !row.sheer_fullness || !row.sheer_roll_width) return;
    row.sheer_parts = Math.round(((row.width * row.sheer_fullness) / row.sheer_roll_width) / 100);
    cur_frm.refresh_field("items");
}

function calculate_fabric_qty(row) {
    if (!row.height || !row.fabric_parts || !row.qty) return;
    row.fabric_qty = (((row.height + 30) / 100) * row.fabric_parts) * row.qty;
    cur_frm.refresh_field("items");
}

function calculate_sheer_qty(row) {
    if (!row.height || !row.sheer_parts || !row.qty) return;
    row.sheer_qty = (((row.height + 30) / 100) * row.sheer_parts) * row.qty;
    cur_frm.refresh_field("items");
}

async function row_calculate(row, frm, item_map) {
    for (let item of item_map) {
        if (item.item_code === row.track_type) {
            row.corner_lock_qty = row.qty * 2;
            row.corner_qty = Math.round(row.width / 65) * row.qty;

            const common_motor_fields = () => {
                row.track_qty = (row.width - 14) * row.qty;
                row.belt_qty = (((row.width * 2) + 20) / 100) * row.qty;
                row.overlap_qty = row.qty;
                row.plastic_baser_qty = row.open_from === "Middle" ? row.qty * 2 : row.qty;
                row.motor_base_qty = row.qty;
                row.remote_qty = row.qty;
            };

            const common_manual_fields = () => {
                row.track_qty = (row.width / 100) * row.qty;
                row.overlap_qty = 0;
                row.motor_base_qty = 0;
                row.remote_qty = 0;
            };

            switch (item.item_key) {
                case "glydea_american":
                case "forest_motorized_american":
                    common_motor_fields();
                    row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
                    break;
                case "glydea_wave":
                case "forest_motorized_wave":
                    common_motor_fields();
                    row.runner_qty = (row.width / 100) * row.qty;
                    break;
                case "manual_american":
                case "forest_manual_american":
                    common_manual_fields();
                    row.runner_qty = Math.round(row.width / 100 * 10) * row.qty;
                    break;
                case "manual_wave":
                case "forest_manual_wave":
                    common_manual_fields();
                    row.runner_qty = (row.width / 100) * row.qty;
                    break;
            }

            frm.refresh_field("items");
            return;
        }
    }
}

async function accessories_setup(row, frm, item_map) {
    for (let item of item_map) {
        if (item.item_code === row.track_type) {
            row.track = item.track;
            row.runner = item.runner;
            row.belt = item.belt;
            row.overlap = item.overlap;
            row.plastic_baser = item.plastic_baser;
            row.motor_base = item.motor_base;
            row.corner = item.corner;
            row.corner_lock = item.corner_lock;
            row.motor = item.motor;
            row.remote = item.remote;
            row.fabric_tape = item.fabric_tape;
        }
    }
    frm.refresh_field("items");
}
