/*
 * Example notices for trying NoticeBridge.
 * These are made up (the school and people are fictional), but they are written
 * in the same style as real notices that families receive.
 */
(function (root) {
  "use strict";
  var SAMPLES = [
    {
      id: "trip",
      title: "Field trip",
      text:
        "Dear Parents and Guardians,\n\n" +
        "We are writing to inform you that Grade 4 will be taking a field trip to the American Museum of Natural History on Thursday, March 12. " +
        "Students will depart from school at 9:15 a.m. and return prior to dismissal at 2:40 p.m. " +
        "In order to participate, each student must return the signed permission slip no later than Friday, March 6. " +
        "The cost of the trip is $12, which covers admission and transportation. Please remit payment in cash or by check payable to Riverside Elementary. " +
        "If cost is a concern, please contact Ms. Alvarez at malvarez@riverside-elem.org and we will ensure your child can attend at no cost. " +
        "Students should bring a bagged lunch with no glass containers and wear comfortable sneakers. " +
        "We are also looking for two chaperones; if you are interested, kindly notify the main office at (718) 555-0142.\n\n" +
        "Thank you for your continued support,\nRiverside Elementary School"
    },
    {
      id: "conference",
      title: "Parent-teacher conferences",
      text:
        "Dear Families,\n\n" +
        "Parent-teacher conferences will take place on Wednesday, November 18. Students will have an early dismissal at 11:30 a.m. on that day, and there will be no after-school program. " +
        "Afternoon conferences will be held from 1:00 p.m. to 3:00 p.m. and evening conferences from 4:30 p.m. to 7:30 p.m. " +
        "Please sign up for a 10-minute time slot using the form sent home in your child's folder and return it by Friday, November 13. " +
        "Interpretation services are available free of charge in any language; please indicate your preferred language on the form. " +
        "Report cards will be distributed during conferences. " +
        "If you are unable to attend, please call the main office at 718-555-0142 to arrange a phone conference.\n\n" +
        "Sincerely,\nThe Riverside Elementary Team"
    },
    {
      id: "health",
      title: "Health forms",
      text:
        "IMPORTANT REMINDER\n\n" +
        "Per state regulations, all students entering Kindergarten and Grade 6 are required to submit proof of the following immunizations: MMR (2 doses), Tdap, and Varicella. " +
        "Documentation must be submitted to the school nurse no later than 10/1. " +
        "Students without the required documentation may be excluded from attendance until the documentation is received. " +
        "Additionally, a completed physical exam form (CH-205) dated within the last 12 months is mandatory for all new students. " +
        "Free immunizations are available at community health clinics; please contact the school nurse, Mr. Chen, at nurse@riverside-elem.org for a list of locations. " +
        "If your child has a food allergy or requires medication during the school day, please ensure that the Medication Administration Form is returned to the nurse's office prior to the first day of school."
    },
    {
      id: "schedule",
      title: "Schedule changes",
      text:
        "Upcoming Calendar Changes\n\n" +
        "• School will be closed on Monday, January 18 in observance of Dr. Martin Luther King Jr. Day.\n" +
        "• Friday, January 29 is a half day for students. Dismissal will be at 11:45 a.m.\n" +
        "• Picture Day is Tuesday, February 2. Order forms are attached; photo packages start at $18. Purchasing photos is optional.\n" +
        "• Midwinter recess: no school from February 15 through February 19. Classes resume Monday, February 22.\n" +
        "• The PTA will hold a general meeting on Thursday, February 4 at 6:00 p.m. in the library. All families are invited and childcare will be provided.\n\n" +
        "Please remember that students arriving after 8:15 a.m. will be marked tardy."
    }
  ];
  if (typeof module !== "undefined" && module.exports) module.exports = SAMPLES;
  else root.NOTICE_SAMPLES = SAMPLES;
})(this);
