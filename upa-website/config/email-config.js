/* UPA email settings (confirmation codes for sign-up and password reset).
   The site sends email with EmailJS (free plan: 200 emails a month) from the
   Gmail account you connect there. Leave the values empty and the site shows
   the code on screen instead of emailing it.

   Setup (about 10 minutes):
   1. Create a free account at https://www.emailjs.com
   2. Email Services > Add New Service > Gmail > connect the Gmail account
      that should send the codes. Copy the Service ID.
   3. Email Templates > Create New Template.
        To Email:  {{to_email}}
        Subject:   Your UPA code: {{code}}
        Content:   Hi {{to_name}}, use {{code}} to {{purpose}}.
                   The code expires in {{expires}}. If you didn't ask for it,
                   ignore this email.
      Save, then copy the Template ID.
   4. Account > General: copy the Public Key.
   5. Paste the three values below and upload the site again.

   Note: these values are public by design (they only allow sending this
   template). In EmailJS > Account > Security you can limit sending to your
   website's address. */
window.UPA_EMAIL = {
  serviceId: "",
  templateId: "",
  publicKey: ""
};
