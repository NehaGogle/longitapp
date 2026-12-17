const collections = {
  commerce:[
    ['slides/01.jpg','Make the everyday yours.','From a favourite mug to the bag you take everywhere, find pieces made to last.'],
    ['slides/02.jpg','Considered pieces for home.','Discover warm textures, small-batch ceramics and lighting that changes a room.']
  ],
  property:[
    ['slides/03.jpg','A neighbourhood that feels right.','Compare apartments by location, budget and the things you want close by.'],
    ['slides/04.jpg','See how it feels in person.','Shortlist your favourites and arrange a private viewing.']
  ],
  hospital:[
    ['slides/05.jpg','Plan your hospital visit.','Find outpatient departments, planned admission details and visitor information.'],
    ['slides/06.jpg','Find the diagnostics desk.','Explore imaging and laboratory information before your appointment.']
  ],
  clinic:[
    ['slides/07.jpg','An easier first visit.','Find appointments, check opening hours and ask reception about your visit.'],
    ['slides/10.jpg','Meet your local care team.','Explore the doctor directory and choose an outpatient appointment.']
  ],
  restaurant:[
    ['dining/dish-5.jpg','From the seasonal kitchen.','Explore today’s menu and choose your favourites for pickup.'],
    ['dining/dish-9.jpg','Save room for dessert.','Finish with something sweet or reserve a table for your next gathering.']
  ],
  coaching:[
    ['slides/08.jpg','Learn by building something.','Join a cohort and practise with real projects, feedback and a clear plan.'],
    ['slides/09.jpg','A mentor in your corner.','Meet the faculty and find a course that fits your next step.']
  ],
  hotel:[
    ['stays/room-2.jpg','Wake up somewhere quieter.','Compare rooms and suites, then check rates for your travel dates.'],
    ['stays/room-4.jpg','Make it a longer weekend.','Explore larger stays and ask the team about what to do while you’re here.']
  ],
  salon:[
    ['beauty/editorial-2.jpg','Time for a fresh look.','Find your treatment, choose an artist and book time for yourself.'],
    ['beauty/editorial-9.jpg','Make an occasion of it.','Plan event styling and ask about booking for your group.']
  ],
  fitness:[
    ['training/forge-3.jpg','Find your next session.','Browse the training timetable and reserve your place in a small group.'],
    ['training/forge-7.jpg','Build a routine that lasts.','Compare membership plans and ask about getting started with a coach.']
  ]
};

export function nicheHeroSlides(nicheId){
  const entries = collections[nicheId];
  if(!entries) return [];
  const slides = [['','',''],...entries];
  return slides.map(([path,headline,subhead],index)=>({
    id:`${nicheId}-hero-${index+1}`,
    image:path ? `${import.meta.env.BASE_URL}${path}` : '',
    headline,subhead,position:{x:50,y:50,scale:100}
  }));
}
