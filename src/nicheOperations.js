export const nicheOperations = {
  commerce:{label:'Shopping help',catalog:['products','Products'],metrics:[['products','Catalogue products'],['orders','Orders'],['wishlist','Saved items']],operations:'Store operations',topics:['Product availability','Bulk & gifting order','Delivery & returns']},
  property:{label:'Property help',catalog:['properties','Properties'],metrics:[['properties','Listings'],['inquiries','Property enquiries'],['visits','Site visits']],operations:'Listings & visits',topics:['Buying or renting','Private viewing','Listing a property']},
  hospital:{label:'Hospital visit help',catalog:['doctors','Specialists'],metrics:[['doctors','Specialists'],['appointments','Outpatient appointments']],operations:'Outpatient desk',topics:['Planned admission','Diagnostics desk','Visiting hours & accessibility','Billing & insurance']},
  clinic:{label:'Clinic visit help',catalog:['doctors','Doctors'],metrics:[['doctors','Doctors'],['appointments','Appointments']],operations:'Clinic reception',topics:['First visit information','Follow-up logistics','Video appointment help','Hours & accessibility']},
  restaurant:{label:'Dining help',catalog:['menu','Menu items'],metrics:[['menu','Menu items'],['orders','Pickup orders'],['reservations','Table reservations']],operations:'Menu & reservations',topics:['Private dining','Group reservation','Pickup order help','Dietary information']},
  coaching:{label:'Course help',catalog:['courses','Courses'],metrics:[['courses','Courses'],['enrollments','Enrolments'],['admissions','Applications']],operations:'Courses & admissions',topics:['Course selection','Cohort schedule','Fees & group enrolment']},
  hotel:{label:'Stay help',catalog:['rooms','Rooms & suites'],metrics:[['rooms','Room types'],['bookings','Stay bookings'],['guests','Guest profiles']],operations:'Rooms & reservations',topics:['Group stay','Transfers & arrival','Accessibility','Resort experiences']},
  salon:{label:'Salon help',catalog:['services','Treatments'],metrics:[['services','Treatments'],['appointments','Salon appointments'],['staff','Artists']],operations:'Treatments & bookings',topics:['Event styling','Treatment availability','Group booking']},
  fitness:{label:'Training help',catalog:['classes','Classes'],metrics:[['classes','Classes'],['bookings','Session bookings'],['memberships','Membership signups']],operations:'Classes & membership',topics:['First session','Personal coaching','Membership help','Group training']}
};

export const recordList = value=>Array.isArray(value) ? value : [];
export const requestStatuses = ['New','In progress','Resolved'];
