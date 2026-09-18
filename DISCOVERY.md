 

Part 1 

    The affected stakeholders are Patients using the system, clinicians, managers and coordinators. The current difficulty is that data is being lost, inconsistent or repeat data, unreliable, and requiring manual intervention to clean it up. The consequences are that users are unable to reliably view data. 
     

    The clinicians are primary stakeholders. 
     

-MVP: 
We could help the clinicians complete their daily data entry tasks by updating their current workflow to be more accurate and automated, along with app with a UI that's easy to understand so that all the data is in one place, while restricting users to enter data without approval from a higher-up. 

 

Part 2 

“Assumption cards” are just a structured way to capture claims the team is relying on but has not yet verified.  

  

Patients, referral coordinators, clinicians, receiving specialists, clinic 
managers, and privacy or compliance staff 

 

Use this format for each card: card 1 

- Assumption: We believe the patients currently need a more reliable and informative portal where they can submit information securely. 

- Consequence: If this is wrong, patients will submit information that may have already been submitted or there could be confusion regarding status and information. 

- Evidence needed: One of the current issues is that patients submit information multiple times, leading to duplicates and more confusion for clinicians. 

- Question: What changes would help make the current information submission process better? 

- Risk rank: 1 
 

Use this format for each card: card 2 

- Assumption: We believe the referral coordinators currently need a more consistent, and automated system where they can coordinate referrals with more ease. 

- Consequence: If this is wrong, coordinators will have inconsistent data, and a system that requires heavy manual maintenance and intervention. 

- Evidence needed: A current issue is that there is inconsistent and/or lost data within the system. The system itself also requires monthly manual maintenance/intervention.  

- Question: What changes would make the system more consistent, or easier to automate? 

- Risk rank: 2 
 

Use this format for each card: card 3 

- Assumption: We believe [receiving specialists] currently does or needs [the proper receipts of the data for every patient for the database of medical supplies]. 

- Consequence: If this is wrong, [receiving specialists will be receiving incomplete, unproper or wrong information when filling out medical supplies and patient history in the database]. 

- Evidence needed: Duplicate or wrong information will be printed out, leading to a liability in the system to print the right information for their patients. 

- Question: How will the database be made easier to automatically or manually fill out the data as cleanly as possible? 

- Risk rank: 4 
 

Use this format for each card: card 4 

- Assumption: We believe compliance staff currently need better/more accurate tracking of data. 

- Consequence: If this is wrong, a new data tracking/categorization process may provide little value. 

- Evidence needed: Investigating past records that were viewed/edited by the compliance staff. 

- Question: Walk us through how you find a patient's data, how you update it, and how you use it . 

- Risk rank: 5. 
 

Use this format for each card: card 5 

- Assumption: We believe clinic managers currently lose records of patients due to the inconsistent status and repeat information. 

- Consequence: If this is wrong, automated tracking of data and classification may provide little no value. 

- Evidence needed: An investigation into the software the clinic managers are currently using would allow us to see where the process is failing. 

- Question: Walk us through the process of updating or adding data into a patient's profile? 

- Risk rank: 3 

   

Create one assumption in each readiness area: 

1. Problem and users - 1 

2. Evidence that the problem matters - 5 

3. Feasible independent MVP - 2 

4. Data/API/system access and fallback - 4 

5. Technical and verification approach - 3 

 

Part 3 

     Patient: What changes would help make the current information submission process better? 

    Assuming the submission process is slow and inaccurate 

    If they said it was slow but accurate, we could prioritize speeding up the API calls or removing unnecessary API calls. 

    Patient: How have you been impacted by incorrect data or data loss? 

    If the patient has had some of their data lost or be recorded incorrectly 

    If the patient said that they had data incorrectly recorded, we could add a system that checks previous records for inconsistencies.  

    Patient: How do you submit your data? 
    			Through the app on my device for each appointment and fill out the 			forms provided before or during the appointment. 

		      1. Check to see if the app is compliant in saving, autosaving and 				drafting forms that are filled out for the patient.  

     Coordinators: If you could have one thing to make the data entry process easier, what would it be? 

    We are assuming that the data entry process is inaccurate and slow 
    	1. If we are told it is inaccurate but fast, we can debug where the data is going wrong and create a system to try and correct the losses along the way. 

    Coordinators: How much time would you save if the data entry process was automated? 

    I would save hours as I wouldn’t need to manually intervene with any incorrect data in the system. 

    If dealing with incorrect or inconsistent data was the main issue, we could have a validation process that flags any issue and then corrects it or offers simple solutions.  

What is due today? 


- A draft DISCOVERY.md on a branch or in a pull request. 

- Five ranked assumptions. 

- Five discovery questions linked to those assumptions. 

- Discovery-labeled GitHub issues. 

- The sibling team’s challenge. 

- One recorded Keep, Stop, or Try action. 

- Evidence of each member’s visible contribution for the possible individual studio check. 


challenge from team 7:

How do you deal with receiving specialist, entering and referring data that is faulty or out of their scope?