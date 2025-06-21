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
    async validate(frm){        
            
            let total_srmtr = 0;
            frm.doc.finish_goods = [];
            let itemQtyMap = {};

            let finish_goods_row = await frappe.db.get_doc('Curtain Management Settings');
            frm.doc.finish_goods = [];
            
            let calculation_type = frm.doc.item_calculations; 
            // Clear finish_goods child table
            frm.doc.finish_goods = [];
            if (finish_goods_row.enable_line_item_calculations==1 && calculation_type == 'Line Item Wise'){
                calculation_type= 'Line Item Wise';
            }else{
                calculation_type= 'Product Wise';
            }


            

            console.log(finish_goods_row.curtain_roll_finish_goods)

            if (calculation_type === 'Line Item Wise') {
                // New logic: One row per item in `items`
                
                for (let item of frm.doc.items) {
                    let real_area = (item.width*item.height/100)/100;
                    let width = item.width;

                    if(frm.doc.curtain_roll_calculation === "Width Wise" && item.width < 100){
                        width = 100;
                    }

                    let area = (width * item.height / 100) / 100;

                    let row = frm.add_child('finish_goods');
                    row.finish_goods = "Curtain ROll Piece"
                    row.qty = area * item.qty;
                    if(item.type === "Manual"){
                        row.description = `Curtain Roll - W${item.width}cm x H${item.height}cm, Qty: ${item.qty}, Type: ${item.type}, ${item.chain}: ${item.chain_qty}${item.chain_uom}, Print: ${item.print}`;
                    }
                    else{
                        row.description = `Curtain Roll - W${item.width}cm x H${item.height}cm, Qty: ${item.qty}, Type: ${item.type}, ${item.remote}: ${item.remote_qty}, ${item.motor}: ${item.motor_qty}, Print: ${item.print}`
                    }
                    total_srmtr += real_area*item.qty;
                    if (item.remote) itemQtyMap[item.remote] = (itemQtyMap[item.remote] || 0) + flt(item.remote_qty);
                    if (item.motor) itemQtyMap[item.motor] = (itemQtyMap[item.motor] || 0) + flt(item.motor_qty);
                    if (item.print) itemQtyMap["Print"] = (itemQtyMap["Print"] || 0) + flt(item.print);

                }
            } else {
                // Current logic: One row per finish_goods config, summing all items
                for(let finish_goods of finish_goods_row.curtain_roll_finish_goods){

                let row = frm.add_child('finish_goods');
                row.finish_goods = finish_goods.item_code;
                let total = 0
                



                for(let item of frm.doc.items){
                    console.log("item", item)

                    let real_area = (item.width*item.height/100)/100;

                    let width = item.width;

                    if(frm.doc.curtain_roll_calculation === "Width Wise" && item.width < 100){

                    width = 100;
                    }

                    let area = (width*item.height/100)/100;
                    
                    total += area*item.qty;
                    total_srmtr += real_area*item.qty;

                    if (item.remote) itemQtyMap[item.remote] = (itemQtyMap[item.remote] || 0) + flt(item.remote_qty);
                    if (item.motor) itemQtyMap[item.motor] = (itemQtyMap[item.motor] || 0) + flt(item.motor_qty);
                    if (item.print) itemQtyMap["Print"] = (itemQtyMap["Print"] || 0) + flt(item.print);
                }
                    row.qty = total
                }
            }

            
            frm.doc.total_srmtr = total_srmtr
            add_rmp = frappe.db.get_value("Curtain Management Settings", "Curtain Management Settings", "add_remote_motor_and_print_in_curtain_roll");
            if(add_rmp ){
                for (let item_code in itemQtyMap) {
                    let row = frm.add_child("finish_goods");
                    row.finish_goods = item_code;
                    row.qty = itemQtyMap[item_code];
                }
            }
            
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
    },
    chain: async function(frm, cdt, cdn){
        let settings = await frappe.db.get_doc("Curtain Management Settings");
        let item_map = settings.item_map_curtain_roll;

        function getItemCode(field_name) {
            let item = item_map.find(i => i.item_key === field_name);
            return item ? item.item_code : "";
    }
        let row = frappe.get_doc(cdt, cdn);
        if(row.chain ===  getItemCode("plastic_chain")){
            row.plastic_chain_lock_qty = row.qty
            row.metal_chain_lock_qty = 0
            row.plastic_chain_lock = getItemCode("plastic_chain_lock")
            row.metal_chain_lock = ""
            console.log("plastic_chain_lock", row.plastic_chain_lock)
       
        }else if(row.chain ===  getItemCode("metal_chain")){
            row.plastic_chain_lock_qty = 0
            row.metal_chain_lock_qty = row.qty
            row.metal_chain_lock = getItemCode("metal_chain_lock")
            row.plastic_chain_lock = ""
        }else{
            row.plastic_chain_lock_qty = ""
            row.metal_chain_lock_qty = ""
            row.plastic_chain_lock = ""
            row.metal_chain_lock = ""
        }
        frm.refresh_field("items")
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