import HeroSection from "./HomeSections/HeroSection";
import JobSection from "./HomeSections/JobSection";
import AiSection from "./HomeSections/AiSection";
import HowItWorksSection from "./HomeSections/HowItWorksSection";

const Home = () => {
    return ( 
        <div>
            <HeroSection />
            <HowItWorksSection />
            <JobSection />
            <AiSection />
        </div>
     ); 
}
 
export default Home;