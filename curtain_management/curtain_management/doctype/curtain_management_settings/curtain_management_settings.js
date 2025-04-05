// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Curtain Management Settings", {
	refresh(frm) {
        frm.disable_form();
        for (let fieldname in frm.fields_dict) {
            frm.set_df_property(fieldname, "hidden", 1);
            console.log(fieldname);
        }

        current_user = frappe.session.user
        user_roles = frappe.get_roles(current_user)
        
        if(frappe.user_roles.includes("Curtain management admin")) {
            frm.enable_form();
        }
	},
});
