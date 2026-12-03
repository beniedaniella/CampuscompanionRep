export type MethodCategory = "Compréhension" | "Mémorisation" | "Révision" | "Exercices" | "Organisation";
export type Evidence = "solide" | "modérée" | "contextuelle";
export interface LearningMethod {
  id: string;
  name: string;
  category: MethodCategory;
  emoji: string;
  evidence: Evidence;
  definition: string;
  objective: string;
  principle: string;
  details: string;
  steps: string[];
  example: string;
  medicalExample: string;
  advantages: string[];
  limits: string[];
  mistakes: string[];
  whenToUse: string;
  complementary: string[];
  exercise: string;
  references: string[];
  /** tags used by the method assistant */
  goals: ("comprendre" | "memoriser" | "reviser" | "exercer" | "organiser")[];
  contents: ("mecanismes" | "faits" | "listes" | "problemes" | "cas" | "textes" | "schemas")[];
  struggles: ("comprehension" | "oubli" | "concentration" | "procrastination" | "application" | "temps")[];
  minMinutes: number;
}
export const REF = {
  dunlosky: "Dunlosky, J., Rawson, K. A., Marsh, E. J., Nathan, M. J., & Willingham, D. T. (2013). Improving students' learning with effective learning techniques: Promising directions from cognitive and educational psychology. Psychological Science in the Public Interest, 14(1), 4–58.",
  roediger: "Roediger, H. L., & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. Psychological Science, 17(3), 249–255.",
  karpicke: "Karpicke, J. D., & Blunt, J. R. (2011). Retrieval practice produces more learning than elaborative studying with concept mapping. Science, 331(6018), 772–775.",
  cepeda: "Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. Psychological Bulletin, 132(3), 354–380.",
  rohrer: "Rohrer, D., & Taylor, K. (2007). The shuffling of mathematics problems improves learning. Instructional Science, 35, 481–498.",
  chi: "Chi, M. T. H., de Leeuw, N., Chiu, M.-H., & LaVancher, C. (1994). Eliciting self-explanations improves understanding. Cognitive Science, 18(3), 439–477.",
  novak: "Novak, J. D., & Cañas, A. J. (2008). The theory underlying concept maps and how to construct and use them. Technical Report IHMC CmapTools 2006-01 Rev 01-2008.",
  nesbit: "Nesbit, J. C., & Adesope, O. O. (2006). Learning with concept and knowledge maps: A meta-analysis. Review of Educational Research, 76(3), 413–448.",
  miller: "Miller, G. A. (1956). The magical number seven, plus or minus two: Some limits on our capacity for processing information. Psychological Review, 63(2), 81–97.",
  cowan: "Cowan, N. (2001). The magical number 4 in short-term memory: A reconsideration of mental storage capacity. Behavioral and Brain Sciences, 24(1), 87–114.",
  ericsson: "Ericsson, K. A., Krampe, R. T., & Tesch-Römer, C. (1993). The role of deliberate practice in the acquisition of expert performance. Psychological Review, 100(3), 363–406.",
  zimmerman: "Zimmerman, B. J. (2002). Becoming a self-regulated learner: An overview. Theory Into Practice, 41(2), 64–70.",
  flavell: "Flavell, J. H. (1979). Metacognition and cognitive monitoring: A new area of cognitive–developmental inquiry. American Psychologist, 34(10), 906–911.",
  cirillo: "Cirillo, F. (2018). The Pomodoro Technique. Currency (première diffusion 2006).",
  locke: "Locke, E. A., & Latham, G. P. (2002). Building a practically useful theory of goal setting and task motivation. American Psychologist, 57(9), 705–717.",
  gentner: "Gentner, D. (1983). Structure-mapping: A theoretical framework for analogy. Cognitive Science, 7(2), 155–170.",
  barrows: "Barrows, H. S., & Tamblyn, R. M. (1980). Problem-Based Learning: An Approach to Medical Education. Springer.",
  schmidt: "Schmidt, H. G. (1983). Problem-based learning: rationale and description. Medical Education, 17(1), 11–16.",
  bower: "Bower, G. H. (1970). Analysis of a mnemonic device. American Scientist, 58(5), 496–510.",
  dresler: "Dresler, M., et al. (2017). Mnemonic training reshapes brain networks to support superior memory. Neuron, 93(5), 1227–1235.e6.",
  kornell: "Kornell, N. (2009). Optimising learning using flashcards: Spacing is more effective than cramming. Applied Cognitive Psychology, 23(9), 1297–1317.",
  metcalfe: "Metcalfe, J. (2017). Learning from errors. Annual Review of Psychology, 68, 465–489.",
  norman: "Norman, G. (2005). Research in clinical reasoning: past history and current trends. Medical Education, 39(4), 418–427.",
  larsen: "Larsen, D. P., Butler, A. C., & Roediger, H. L. (2008). Test-enhanced learning in medical education. Medical Education, 42(10), 959–966.",
  bjork: "Bjork, R. A. (1994). Memory and metamemory considerations in the training of human beings. In J. Metcalfe & A. Shimamura (Eds.), Metacognition: Knowing about knowing (pp. 185–205). MIT Press.",
  craik: "Craik, F. I. M., & Lockhart, R. S. (1972). Levels of processing: A framework for memory research. Journal of Verbal Learning and Verbal Behavior, 11(6), 671–684.",
  pressley: "Pressley, M., McDaniel, M. A., Turnure, J. E., Wood, E., & Ahmad, M. (1987). Generation and precision of elaboration. Journal of Experimental Psychology: Learning, Memory, and Cognition, 13(2), 291–300.",
  weinstein: "Weinstein, Y., Madan, C. R., & Sumeracki, M. A. (2018). Teaching the science of learning. Cognitive Research: Principles and Implications, 3, 2.",
  paivio: "Clark, J. M., & Paivio, A. (1991). Dual coding theory and education. Educational Psychology Review, 3(3), 149–210.",
  sweller: "Sweller, J. (1988). Cognitive load during problem solving: Effects on learning. Cognitive Science, 12(2), 257–285.",
  macleod: "MacLeod, C. M., Gopie, N., Hourihan, K. L., Neary, K. R., & Ozubko, J. D. (2010). The production effect: Delineation of a phenomenon. Journal of Experimental Psychology: Learning, Memory, and Cognition, 36(3), 671–685.",
  gollwitzer: "Gollwitzer, P. M. (1999). Implementation intentions: Strong effects of simple plans. American Psychologist, 54(7), 493–503.",
  robinson: "Robinson, F. P. (1946). Effective Study. Harper & Brothers (méthode SQ3R).",
};
