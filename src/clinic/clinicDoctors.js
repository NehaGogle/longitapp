export const DEFAULT_DAYS = [1,2,3,4,5,6];
export const DEFAULT_SLOTS = ['09:00','09:30','10:00','10:30','11:00','14:00','14:30','15:00'];

const doctors = [
  {id:'ananya-rao',name:'Dr. Ananya Rao',department:'General Medicine',experience:12,languages:'English, Hindi, Marathi',video:true,portrait:0,description:'Consultation appointments for adults, routine visits and follow-ups.'},
  {id:'rohan-mehta',name:'Dr. Rohan Mehta',department:'Cardiology',experience:14,languages:'English, Hindi, Gujarati',video:true,portrait:1,description:'Outpatient cardiology consultations and follow-up appointments.'},
  {id:'meera-nair',name:'Dr. Meera Nair',department:'Paediatrics',experience:10,languages:'English, Hindi, Malayalam',portrait:2,description:'Consultation and follow-up appointments for children and adolescents.'},
  {id:'arvind-patel',name:'Dr. Arvind Patel',department:'Orthopaedics',experience:16,languages:'English, Hindi, Gujarati',portrait:3,description:'Outpatient appointments for bone and joint concerns.'},
  {id:'isha-shah',name:'Dr. Isha Shah',department:'Dermatology',experience:8,languages:'English, Hindi, Marathi',video:true,portrait:4,description:'Consultation and follow-up appointments for skin and hair concerns.'},
  {id:'kavita-deshpande',name:'Dr. Kavita Deshpande',department:'Women’s Health',experience:13,languages:'English, Hindi, Marathi',portrait:5,description:'Outpatient gynaecology consultations and follow-up appointments.'}
];

export function sampleClinicDoctors(){
  return doctors.map((doctor,index)=>({...doctor,
    days:index%3===1?[2,3,4,5,6]:[...DEFAULT_DAYS],
    slots:index%3===2?['10:00','10:30','11:00','15:30','16:00']:[...DEFAULT_SLOTS]
  }));
}

const hospitalDoctors = [
  {id:'vikram-kulkarni',name:'Dr. Vikram Kulkarni',department:'Cardiac Sciences',experience:18,languages:'English, Hindi, Kannada',description:'Outpatient appointments with the cardiac sciences team.'},
  {id:'nidhi-menon',name:'Dr. Nidhi Menon',department:'Neurosciences',experience:14,languages:'English, Hindi, Malayalam',description:'Neurology clinic visits and hospital follow-ups.'},
  {id:'sanjay-das',name:'Dr. Sanjay Das',department:'General Surgery',experience:16,languages:'English, Hindi, Bengali',description:'Surgical consultations and follow-up appointments.'},
  {id:'rhea-fernandes',name:'Dr. Rhea Fernandes',department:'Orthopaedics',experience:11,languages:'English, Hindi, Konkani',description:'Outpatient orthopaedics appointments and follow-up visits.'},
  {id:'farah-khan',name:'Dr. Farah Khan',department:'Mother & Child',experience:13,languages:'English, Hindi, Urdu',description:'Hospital consultations with the women’s health team.'},
  {id:'aditya-naik',name:'Dr. Aditya Naik',department:'Gastroenterology',experience:12,languages:'English, Hindi, Kannada',description:'Gastroenterology outpatient visits and follow-ups.'},
  {id:'leena-verma',name:'Dr. Leena Verma',department:'Nephrology',experience:15,languages:'English, Hindi',description:'Outpatient consultations with the kidney care team.'},
  {id:'saira-joseph',name:'Dr. Saira Joseph',department:'Internal Medicine',experience:17,languages:'English, Hindi, Malayalam',video:true,description:'Internal medicine appointments and follow-ups.'}
];

export function sampleHospitalDoctors(){
  return hospitalDoctors.map((doctor,index)=>({...doctor,
    days:index%2?[2,4,6]:[1,3,5],
    slots:index%2?['10:00','10:30','11:00','14:00']:['09:00','09:30','10:00','15:30']
  }));
}
