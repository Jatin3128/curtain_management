frappe.ui.form.on('Quotation', {
    refresh: function(frm) {
		if(frm.doc.docstatus == 0){
			frm.add_custom_button(__('Get Production Items'), function() {
				// Step 1: Ask the user to select the production order doctype
				let d = new frappe.ui.Dialog({
					title: __('Select Production Order Doctype'),
					fields: [
						{
							label: __('Production Order Type'),
							fieldname: 'production_doctype',
							fieldtype: 'Select',
							// TODO: Add additional doctypes as needed
							options: ['Curtain Roll', 'American Curtain', 'Track', 'Shutter','Hospital Track', 'Smart Film'],
							reqd: 1
						},
						{
							label: __('Customer'),
							fieldname: 'customer',
							fieldtype: 'Link',
							options:"Customer",
							reqd: 1,
							default: `${frm.doc.party_name ? frm.doc.party_name : ''}`
						}
					],
					primary_action_label: __('Select'),
					primary_action: async function(values) {

						d.hide();
						let selected_doctype = values.production_doctype;
						if(!frm.doc.party_name){
							frm.doc.quotation_to = "Customer";
							frm.doc.party_name = values.customer;
							frm.refresh_field("quotation_to");
							frm.refresh_field("party_name");
						}
						
						
						// Step 2: Open the MultiSelectDialog for the selected doctype
						let dn = new frappe.ui.form.MultiSelectDialog({
							doctype: selected_doctype,
							target: frm,
							setters: {
								"customer": values.customer
							},
							primary_action_label: __('Add to Quotation'),
							add_filters_group: 1, // Disable primary filters
							date_field: "date",
							columns: ["name", "customer", "finish_goods", "total_sr_mtr"],
							get_query: () => {
								return {
									filters: { 'customer': values.customer, docstatus: 1, quotation: "" }
								};
							},
							async action(selections) {
								console.log('Selected items:', selections);
								for (let row of frm.doc.items) {
									console.log("working")
									if (!row.item_code) {
										frm.doc.items.pop(row);
										console.log("working 12")
									}
								}
								for (let each of selections) {
									let cur_doc = await frappe.db.get_doc(selected_doctype, each);
									
									
									for(let item of cur_doc.finish_goods){
										let cur_item = await frappe.db.get_doc("Item", item.finish_goods);
										let row = frm.add_child('items', {
											"item_code" : item.finish_goods,
											"qty" : item.qty,
											"rate" : item.rate_per_uom,
											"custom_production_order" : cur_doc.name,
											"custom_production_order_type" : selected_doctype,
											"item_name": cur_item.item_name,
											"description": cur_item.description,
											"uom": cur_item.stock_uom,
											"stock_uom": cur_item.stock_uom,
										});

									}
									
									
									
									console.log(cur_doc);
									
								}
								frm.refresh_field("items");
								cur_dialog.hide()
							}
						});
					}
					
				});
				d.show();
			});
		}
		
        if (frm.doc.docstatus == 1) {
            frm.add_custom_button(__('Create BOM'), async function() {
				let consolidated_po = [];
				for (let item of frm.doc.items) {
					if (item.custom_production_order && !consolidated_po.some(po => po.po === item.custom_production_order)) {
						consolidated_po.push({
							"po_type": item.custom_production_order_type,
							"po": item.custom_production_order
						});
					}
				}
				for (let po of consolidated_po) {

					await frappe.call({
						method: "curtain_management.integration.sales.quotation.create_bom",
						args: {
							production_order: po.po,
							production_doctype: po.po_type
						}
					})
				}
            });
            frm.change_custom_button_type('Create BOM', null, 'primary');
        }
    }
})