// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Curtain Roll", {
    onload: async function(frm) {
        frm.set_query("address", function() {
            return {
                filters: {
                    "link_name": frm.doc.customer,
                    "link_doctype": "Customer"
                }
            };
        }
        );
    },
    refresh: async function(frm) {

        frappe.db.get_single_value('Curtain Management Settings', 'enable_line_item_calculations')
            .then(value => {
                frm.toggle_display('item_calculations', value === 1);
            });
            
        if (frm.doc.docstatus == 1 && !frm.doc.quotation) {
            frm.add_custom_button(__('Create Quotation'), async () => {
            
                let quotation_res = await frappe.call({
                    method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.create_quotation",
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
       
    },
    async validate(frm){

        // Ensure calculations run when form loads
        
            
        let total_srmtr = 0;
        frm.doc.finish_goods = [];
        
        let finish_goods_row = await frappe.db.get_doc('Curtain Management Settings');
        let calculation_type = frm.doc.item_calculations; // 'Product Wise' or 'Line Item Wise'
        
        // Clear finish_goods child table
        frm.doc.finish_goods = [];
        if (finish_goods_row.enable_line_item_calculations==1 && calculation_type == 'Line Item Wise'){
            calculation_type= 'Line Item Wise';
        }else{
            calculation_type= 'Product Wise';
        }

        if (calculation_type === 'Line Item Wise') {
            // New logic: One row per item in `items`
            for (let item of frm.doc.items) {
                let area = (item.width * item.height / 100) / 100;
                if (area < 1.0) {
                    area = 1.0;
                }
        
                let row = frm.add_child('finish_goods');
                row.finish_goods = finish_goods_row.curtain_roll_finish_goods[0].item_code
                row.qty = area * item.qty;
        
                total_srmtr += area * item.qty;
            }
        }
        else {
            // Current logic: One row per finish_goods config, summing all items
            for (let finish_goods of finish_goods_row.curtain_roll_finish_goods) {
                let row = frm.add_child('finish_goods');
                row.finish_goods = finish_goods.item_code;
        
                let total = 0;
                for (let item of frm.doc.items) {
                    let area = (item.width * item.height / 100) / 100;
                    if (area < 1.0) {
                        area = 1.0;
                    }
                    total += (area * item.qty);
                }
        
                row.qty = total;
                total_srmtr += total;
            }
        }
        
        frm.doc.total_srmtr = total_srmtr;
        frm.refresh_field('finish_goods');
        frm.refresh_field('total_srmtr');
        
            
    },
    async address(frm){
        address_doc = await frappe.call({
            method: "curtain_management.curtain_management.doctype.curtain_roll.curtain_roll.get_address",
            args: {
                address: frm.doc.address
            }
        });
        frm.set_value('display_address', address_doc.message)
        
    },
    async customer(frm){
        let customer = await frappe.db.get_doc("Customer", frm.doc.customer)
        frm.set_value('address', customer.customer_primary_address)
        
    }

});
frappe.ui.form.on("Curtain Roll Item", {
    items_add: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        console.log("frm.doc.type_of_curtain")
        
        console.log(frm.doc.type_of_curtain)
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        let item_map = settings.item_map_curtain_roll;

        function getItemCode(field_name) {
            let item = item_map.find(i => i.item_key === field_name);
            return item ? item.item_code : "";
    }
       
        row.double_sided_tape = getItemCode("dst")
        row.tube = getItemCode("tube")
        row.bottom = getItemCode("bottom")
        row.fabric = getItemCode("fabric")
        row.bottom_lock = getItemCode("bottom_lock")
        row.macroni_pipe = getItemCode("macroni_pipe")
        row.tape = getItemCode("tape")
        console.log("item_map", item_map)
        frm.refresh_field("items")
    },
    type: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
        console.log(row.name)
        let grid_row = frm.fields_dict.items.grid.grid_rows_by_docname[row.name];
        if (grid_row) {
            if (row.type === "Manual") {
                console.log("manual");
                grid_row.toggle_editable("remote", false);
                grid_row.toggle_reqd("remote", false);
                grid_row.toggle_editable("motor", false);
                grid_row.toggle_reqd("motor", false);
                grid_row.toggle_editable("remote_qty", false);
                grid_row.toggle_reqd("remote_qty", false);
                grid_row.toggle_editable("motor_qty", false);
                grid_row.toggle_reqd("motor_qty", false);
                grid_row.toggle_editable("chain", true);
                grid_row.toggle_reqd("chain", true);
                
                grid_row.toggle_editable("chain_print_qty", true);
                grid_row.toggle_reqd("chain_print_qty", true);
                row.motor_qty = ""
                grid_row.set_field_property('motor_qty', 'read_only', 1)
                row.remote = ""
                row.motor = ""
                row.motor_qty = ""
                row.remote_qty = ""
                
                if(row.height){
                    console.log("height", row.height)
                    row.chain_qty = row.height <=250 ? ((row.height - 50)*2)*row.qty: ((row.height - 70)*2)*row.qty
                    console.log("chain_qty", row.chain_qty)
                    frm.refresh_field("items")
                }else{
                    row.type = ""
                    frm.refresh_field("items")
                    frappe.throw("Please enter height")
                }

            } else if (row.type === "Motorized") {
                row.chain = ""
                row.chain_print_qty = ""
                row.chain_qty = ""
                row.motor_qty = 1
                row.remote_qty = 1
                row.tape = ""
                row.tape_qty = ""
                console.log("motorized");
                grid_row.toggle_editable("remote", true);
                grid_row.toggle_editable("remote_qty", true);
                grid_row.toggle_editable("motor_qty", true);
                grid_row.set_field_property('motor_qty', 'read_only', 0)
                grid_row.set_field_property('remote_qty', 'read_only', 0)

                
                grid_row.toggle_editable("motor", true);
                
                grid_row.toggle_editable("chain", false);
                grid_row.toggle_reqd("chain", false);

            }
            grid_row.refresh();  
        } else {
            console.log("Grid row not found for", row.name);
        }
    

    },
    width: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    },
    height: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    },
    qty: async function(frm, cdt, cdn){
        let row = frappe.get_doc(cdt, cdn);
        calculate_accessories(row, frm)
    }

});

function calculate_accessories(row, frm){
    if( row.type === "Manual"){
        
        if(((row.width*row.height/100)*row.qty)/100 > 4){
            row.pipe="Pipe 45"
            row.machine = "Machine 45"
            
            
        }
        else if(((row.width*row.height/100)*row.qty)/100  <= 4){
            row.pipe="Pipe 38"
            row.machine = "Machine 38"
            
        }
        row.chain_qty = row.height <=250 ? ((row.height - 50)*2)*row.qty: ((row.height*row.qty - 70)*2)*row.qty
        row.chain_print_qty = row.height <=250 ? (row.height - 50)*2: (row.height - 70)*2
        row.double_sided_tape_qty = 0
        row.tube_qty = flt(row.width) - 3
        row.bottom_qty = flt(row.width) - 3
        row.fabric_print_qty = flt(row.width) - 3.5
        row.fabric_qty = flt(row.width*row.height/10000)*row.qty
        
        frm.refresh_field("items")

    } else if (row.type === "Motorized") {
    
        row.chain_qty = ""
        row.chain_print_qty = ""
        row.pipe="Pipe 50"
        // row.machine = "Machine 50"
        row.double_sided_tape_qty = (row.width/100)*row.qty
        row.tube_qty = flt(row.width) - 5
        row.bottom_qty = flt(row.width) - 5.5
        row.fabric_print_qty = flt(row.width) - 6

        row.fabric_qty = flt(row.width*row.height/10000)*row.qty
        
        frm.refresh_field("items")
    }
    else{
        row.pipe=""
        row.machine = ""
        frm.refresh_field("items")
    }
    // for any
    if(row.width && row.qty ){
        row.bottom_lock_qty = row.qty*2
        row.macroni_pipe_qty = (row.width/100)*row.qty
        row.tape_qty = (row.width/100)*row.qty

        frm.refresh_field("items")
    }
}



