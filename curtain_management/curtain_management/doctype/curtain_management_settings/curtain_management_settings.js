// Copyright (c) 2025, Jatin Sarna and contributors
// For license information, please see license.txt

frappe.ui.form.on("Curtain Management Settings", {
	refresh(frm) {
        frm.disable_form();
        if(frappe.get_roles().includes("Curtain management admin")) {
            frm.enable_form();
        }
	},
});
